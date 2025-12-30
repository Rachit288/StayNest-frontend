'use client'

import { Suspense } from "react"
import SuccessContent from "./SuccessContent"

export default function SuccessPage() {
    return (
        <Suspense fallback={<LoadingFallback />}>
            <SuccessContent />
        </Suspense>
    )
}

function LoadingFallback() {
    return (
        <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center p-6">
            <div className="bg-white max-w-md w-full p-12 shadow-xl text-center">
                <div className="w-12 h-12 border-4 border-deepNavy border-t-transparent rounded-full animate-spin mx-auto mb-6"></div>
                <p className="font-serif text-deepNavy">Processing your booking...</p>
            </div>
        </div>
    );
}