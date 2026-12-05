
'use client';

import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useAppContext } from '@/context/app-context';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

export default function ContactListPage() {
    const router = useRouter();
    const { settings } = useAppContext();

    const allStaff = useMemo(() => {
        const combinedStaff = [...(settings.staff || []), ...(settings.ashaWorkers || [])];
        return Array.from(new Map(combinedStaff.map(s => [s.id, s])).values());
    }, [settings.staff, settings.ashaWorkers]);


    return (
        <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
             <div className="flex items-center gap-4">
                <Button variant="default" size="lg" className="h-12 w-12 p-0" onClick={() => router.back()}>
                    <ArrowLeft className="h-6 w-6" />
                </Button>
                <div>
                    <h2 className="text-3xl font-bold tracking-tight">Staff Contact List</h2>
                    <p className="text-muted-foreground">A quick overview of all staff contacts.</p>
                </div>
            </div>
            <Card>
                <CardHeader>
                    <CardTitle>All Team Members</CardTitle>
                    <CardDescription>Contact details for all staff and ASHA workers.</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Name</TableHead>
                                    <TableHead>Role</TableHead>
                                    <TableHead>Mobile Number</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {allStaff.map(member => (
                                    <TableRow key={member.id}>
                                        <TableCell>{member.name}</TableCell>
                                        <TableCell>{member.role}</TableCell>
                                        <TableCell>{Array.isArray(member.mobile) ? member.mobile.join(', ') : member.mobile || 'N/A'}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>
        </div>
    )
}
