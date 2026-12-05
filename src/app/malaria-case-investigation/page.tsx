
"use client";

import React from 'react';

// This page has been disabled to fix a build error.
export default function DisabledMalariaCaseInvestigationPage() {
    
    if (typeof window !== 'undefined') {
        const { useRouter } = require('next/navigation');
        const router = useRouter();
        React.useEffect(() => {
            router.replace('/');
        }, [router]);
    }

    return null;
}
