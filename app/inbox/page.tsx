'use client'

import { Suspense } from 'react';
import InboxContent from './InboxContent'; // New component below
import { Loader2 } from 'lucide-react';

export default function InboxPage() {
    return (
        <Suspense fallback={<InboxLoadingFallback />}>
            <InboxContent />
        </Suspense>
    );
}

// Loading fallback (can be simple or styled)
function InboxLoadingFallback() {
    return (
        <div className="flex h-screen pt-20 bg-[#FAFAFA] items-center justify-center">
            <div className="flex flex-col items-center">
                <Loader2 className="w-12 h-12 text-goldAccent animate-spin mb-4" />
                <p className="font-serif text-deepNavy">Loading your conversations...</p>
            </div>
        </div>
    );
}