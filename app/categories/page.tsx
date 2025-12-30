'use client';

import React, { Suspense } from 'react';
import CategoriesContent from './CategoriesContent'; // New component below
import { Loader2 } from 'lucide-react';

export default function CategoriesPage() {
  return (
    <Suspense fallback={<CategoriesLoadingFallback />}>
      <CategoriesContent />
    </Suspense>
  );
}

// Simple loading fallback (can be styled more if you want)
function CategoriesLoadingFallback() {
  return (
    <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center">
      <div className="flex flex-col items-center">
        <Loader2 className="w-12 h-12 text-goldAccent animate-spin mb-4" />
        <p className="font-serif text-deepNavy">Loading collections...</p>
      </div>
    </div>
  );
}