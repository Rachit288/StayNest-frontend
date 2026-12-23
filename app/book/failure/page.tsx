'use client';

import React, { Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { RotateCcw, AlertCircle, MessageSquare } from 'lucide-react'; // Using Lucide to match your app
import Footer from '@/components/footer/Footer';
import Link from 'next/link';

function FailureContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  // Get real error from URL (Stripe sends 'error_message')
  const errorMessage = searchParams.get('error_message') || "We were unable to process your payment.";
  const errorCode = searchParams.get('error_code') || "transaction_failed";

  return (
    <div className="bg-[#FAFAFA] font-sans text-deepNavy min-h-screen flex flex-col selection:bg-[#ef4444] selection:text-white">

      {/* Navigation */}
      <nav className="w-full h-20 bg-white border-b border-gray-200 flex items-center justify-center z-50">
        <Link href="/" className="font-serif text-2xl font-bold tracking-wider hover:text-goldAccent transition-colors">
          StayNest<span className="text-goldAccent">.</span>
        </Link>
      </nav>

      <main className="flex-1 container mx-auto px-6 py-16 max-w-2xl flex items-center justify-center">

        <div className="bg-white border border-red-100 shadow-xl p-8 md:p-16 text-center rounded-sm w-full relative overflow-hidden animate-fade-in-up">

          {/* Subtle Background Pattern */}
          <div className="absolute top-0 right-0 -mt-8 -mr-8 w-32 h-32 bg-red-50 rounded-full blur-3xl opacity-50"></div>
          <div className="absolute bottom-0 left-0 -mb-8 -ml-8 w-32 h-32 bg-goldAccent/10 rounded-full blur-3xl opacity-50"></div>

          {/* Icon */}
          <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-6 border border-red-100">
            <AlertCircle className="w-8 h-8 text-red-500" />
          </div>

          <h1 className="font-serif text-3xl md:text-4xl text-deepNavy mb-4">Payment Unsuccessful</h1>
          <p className="text-[#6A6A6A] mb-8 leading-relaxed">
            {errorMessage}
          </p>

          <div className="bg-gray-50 border border-gray-200 p-4 mb-8 text-sm text-deepNavy inline-block rounded">
            <span className="font-bold block mb-1 uppercase text-[10px] tracking-widest text-mutedGrey">Error Code</span>
            <span className="font-mono text-red-500">{errorCode}</span>
          </div>

          <div className="flex flex-col gap-4">
            <button
              onClick={() => router.back()} // Go back to Checkout to try again
              className="w-full bg-deepNavy text-white py-4 font-bold uppercase text-xs tracking-[0.2em] hover:bg-goldAccent hover:text-deepNavy transition-all shadow-lg flex items-center justify-center gap-2"
            >
              <RotateCcw size={14} /> Try Again
            </button>

            <button
              onClick={() => router.back()}
              className="w-full bg-transparent border border-gray-200 text-[#6A6A6A] py-4 font-bold uppercase text-xs tracking-[0.2em] hover:border-deepNavy hover:text-deepNavy transition-all"
            >
              Use a Different Card
            </button>
          </div>

          <div className="mt-8 pt-8 border-t border-gray-100">
            <p className="text-[#6A6A6A] text-sm mb-2">Need help?</p>
            <a href="#" className="font-bold text-deepNavy text-sm hover:text-goldAccent transition-colors flex items-center justify-center gap-2">
              <MessageSquare size={14} /> Chat with Support
            </a>
          </div>

        </div>

      </main>
    </div>
  );
}

export default function FailurePage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <FailureContent />
    </Suspense>
  );
}