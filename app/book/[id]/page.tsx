'use client'

import { Suspense } from 'react';
import CheckoutContent from './CheckoutContent'; // New component
import { Loader2 } from 'lucide-react';

export default function CheckoutPage() {
    return (
        <Suspense fallback={<CheckoutLoadingFallback />}>
            <CheckoutContent />
        </Suspense>
    );
}

function CheckoutLoadingFallback() {
    return (
        <div className="h-screen flex items-center justify-center bg-[#FAFAFA]">
            <Loader2 className="w-12 h-12 text-goldAccent animate-spin" />
        </div>
    );
}