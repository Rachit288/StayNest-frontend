'use client'

import api from '@/lib/axios';
import { Check, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import React, { useEffect, useState } from 'react';

// In Next.js (App Router), you'd access searchParams to get the payment_intent_id
// export default function SuccessPage({ searchParams }: { searchParams: { payment_intent: string } }) {

export default function SuccessPage() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const bookingId = searchParams.get('bookingId');
    const redirectStatus = searchParams.get('redirect_status');
    const [status, setStatus] = useState<'loading' | 'success'>('loading');
    const [booking, setBooking] = useState<any>(null);

    // Simulation: Scroll to top on load
    useEffect(() => {

        if (redirectStatus === 'failed') {
            const msg = searchParams.get('error_message') || "Payment failed";
            router.push(`/book/failure?error_message=${encodeURIComponent(msg)}`);
            return;
        }

        if (!bookingId) return;

        if (!redirectStatus) {
            router.replace('/');
            return;
        }

        if (redirectStatus === 'succeeded') {
            setStatus('success');

            let attempts = 0;
            const poll = async () => {
                try {
                    const res = await api.get(`/bookings/${bookingId}`);
                    if (res.data.status === 'confirmed') {
                        setBooking(res.data);
                        setStatus('success');
                    } else {
                        if (attempts < 5) {
                            attempts++;
                            setTimeout(poll, 1000);
                        } else {
                            setStatus('success');
                        }
                    }
                } catch (e) {
                    console.error(e);
                }
            }
            poll();

        }
    }, []);

    return (
        <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center p-6">
            <div className="bg-white max-w-lg w-full p-12 shadow-xl border-t-4 border-goldAccent text-center">
                {status === 'loading' ? (
                    <div className="flex flex-col items-center">
                        <Loader2 className="w-12 h-12 text-goldAccent animate-spin mb-6" />
                        <h2 className="font-serif text-2xl text-deepNavy">Confirming payment...</h2>
                    </div>
                ) : (
                    <div className="animate-fade-in-up">
                        <div className="w-20 h-20 bg-deepNavy rounded-full flex items-center justify-center mx-auto mb-8 shadow-xl">
                            <Check className="w-10 h-10 text-goldAccent" />
                        </div>
                        <h1 className="font-serif text-4xl text-deepNavy mb-6">You're going to {booking?.listing?.location || "Sanctuary"}!</h1>
                        <p className="text-mutedGrey mb-10">Your reservation is confirmed. Pack your bags.</p>
                        <div className="space-y-3">
                            <Link href="/dashboard" className="block w-full bg-deepNavy hover:bg-goldAccent text-white py-4 font-bold uppercase text-xs tracking-[0.2em]">View Itinerary</Link>
                            <Link href="/" className="block w-full py-4 font-bold uppercase text-xs tracking-[0.2em] text-deepNavy hover:border-black">Return Home</Link>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}