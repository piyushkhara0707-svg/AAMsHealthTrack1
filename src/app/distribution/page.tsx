"use client";

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Truck, Gift } from 'lucide-react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Apple, Eye } from 'lucide-react';
import { MosquitoIcon } from '@/components/icons';

const distributionSections = [
  {
    title: "Nutrition Kit Distribution",
    description: "Manage and track distribution of nutrition kits to beneficiaries.",
    href: "/distribution/nutrition-kit",
    icon: Apple,
  },
  {
    title: "Mosquito Net (LLIN) Distribution",
    description: "Record distribution of Long-Lasting Insecticidal Nets.",
    href: "/distribution/mosquito-net",
    icon: MosquitoIcon,
  },
  {
    title: "Spectacles Distribution",
    description: "Track distribution of spectacles to beneficiaries.",
    href: "/distribution/spectacles",
    icon: Eye,
  },
   {
    title: "Donations",
    description: "Track donations made by CSR partners to beneficiaries.",
    href: "/distribution/donations",
    icon: Gift,
  },
];

export default function DistributionPage() {
    const router = useRouter();

    return (
        <div className="flex-1 space-y-4 p-4 md:p-8 pt-6 page-distribution">
            <div className="flex items-center gap-4">
                <Button variant="default" size="lg" className="h-12 w-12 p-0 border-2 border-primary-foreground/50 shadow-lg" onClick={() => router.back()}>
                    <ArrowLeft className="h-6 w-6" />
                </Button>
                <h2 className="text-3xl font-bold tracking-tight">Distribution</h2>
            </div>
            
             <Card>
                <CardHeader>
                    <CardTitle>Distribution Management</CardTitle>
                    <CardDescription>Select a category to view or manage distribution records.</CardDescription>
                </CardHeader>
                <CardContent className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {distributionSections.map((section) => (
                        <Link href={section.href} key={section.href}>
                             <Card className="hover:shadow-lg hover:-translate-y-1 transition-transform duration-300 h-full">
                                <CardHeader>
                                    <div className="flex items-center gap-3">
                                        <div className="p-2 bg-primary/10 rounded-md">
                                            <section.icon className="h-6 w-6 text-primary" />
                                        </div>
                                        <CardTitle className="text-lg font-medium">
                                            {section.title}
                                        </CardTitle>
                                    </div>
                                </CardHeader>
                                <CardContent>
                                    <p className="text-sm text-muted-foreground">
                                        {section.description}
                                    </p>
                                </CardContent>
                            </Card>
                        </Link>
                    ))}
                </CardContent>
            </Card>
        </div>
    );
}
