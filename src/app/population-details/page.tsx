
"use client";

import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Users } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from '@/components/ui/table';
import { useAppContext } from '@/context/app-context';
import SetupScreen from '@/components/setup-screen';

export default function PopulationDetailsPage() {
    const router = useRouter();
    const { settings, isInitialSetup } = useAppContext();

    const faliyasWithPopulation = useMemo(() => {
        return (settings.faliyas || []).map(faliya => ({
            ...faliya,
            male: faliya.malePopulation || 0,
            female: faliya.femalePopulation || 0,
            total: (faliya.malePopulation || 0) + (faliya.femalePopulation || 0),
        }));
    }, [settings.faliyas]);

    const grandTotal = useMemo(() => {
        return faliyasWithPopulation.reduce((acc, faliya) => {
            acc.male += faliya.male;
            acc.female += faliya.female;
            acc.total += faliya.total;
            return acc;
        }, { male: 0, female: 0, total: 0 });
    }, [faliyasWithPopulation]);

    if (isInitialSetup) {
      return <SetupScreen />
    }

    return (
        <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
            <div className="flex items-center gap-4">
                <Button variant="default" size="lg" className="h-12 w-12 p-0" onClick={() => router.back()}>
                    <ArrowLeft className="h-6 w-6" />
                </Button>
                <div>
                    <h2 className="text-3xl font-bold tracking-tight">Faliya-wise Population Details</h2>
                    <p className="text-muted-foreground">Population breakdown for {settings.aamCentreName}.</p>
                </div>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><Users /> Population Summary</CardTitle>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Faliya Name</TableHead>
                                <TableHead className="text-right">Male</TableHead>
                                <TableHead className="text-right">Female</TableHead>
                                <TableHead className="text-right font-bold">Total</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {faliyasWithPopulation.map(faliya => (
                                <TableRow key={faliya.id}>
                                    <TableCell className="font-medium">{faliya.name}</TableCell>
                                    <TableCell className="text-right">{faliya.male.toLocaleString()}</TableCell>
                                    <TableCell className="text-right">{faliya.female.toLocaleString()}</TableCell>
                                    <TableCell className="text-right font-bold">{faliya.total.toLocaleString()}</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                        <TableFooter>
                            <TableRow className="text-base">
                                <TableCell className="font-bold">Grand Total</TableCell>
                                <TableCell className="text-right font-bold">{grandTotal.male.toLocaleString()}</TableCell>
                                <TableCell className="text-right font-bold">{grandTotal.female.toLocaleString()}</TableCell>
                                <TableCell className="text-right font-extrabold text-lg">{grandTotal.total.toLocaleString()}</TableCell>
                            </TableRow>
                        </TableFooter>
                    </Table>
                </CardContent>
            </Card>
        </div>
    );
}
