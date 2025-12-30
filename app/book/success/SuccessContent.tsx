'use client';

import api from '@/lib/axios';
import { Check, Loader2, AlertCircle } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';

export default function SuccessContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const bookingId = searchParams.get('bookingId');
  const redirectStatus = searchParams.get('redirect_status');

  const [status, setStatus] = useState<'loading' | 'success' | 'pending' | 'error'>('loading');
  const [booking, setBooking] = useState<any>(null);

  useEffect(() => {
    if (!bookingId) {
      router.push('/');
      return;
    }

    if (redirectStatus === 'failed') {
      router.push('/book/failure?error_message=Payment%20failed%20or%20canceled');
      return;
    }

    if (!redirectStatus) {
      toast.error("Invalid payment session.");
      router.push('/');
      return;
    }

    let attempts = 0;
    const maxAttempts = 15;

    const checkBooking = async () => {
      try {
        const res = await api.get(`/bookings/${bookingId}`);
        const bookingData = res.data;

        if (bookingData.status === 'confirmed' && bookingData.paymentStatus === 'paid') {
          setBooking(bookingData);
          setStatus('success');
        } else if (bookingData.status === 'failed') {
          setStatus('error');
        } else {
          if (attempts < maxAttempts) {
            attempts++;
            setTimeout(checkBooking, 1500);
          } else {
            setStatus('pending');
          }
        }
      } catch (err) {
        console.error(err);
        if (attempts < maxAttempts) {
          attempts++;
          setTimeout(checkBooking, 2000);
        } else {
          setStatus('error');
        }
      }
    };

    checkBooking();
  }, [bookingId, redirectStatus, router]);

  // Render states (same as before)
  if (status === 'loading' || status === 'pending') {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center p-6">
        <div className="bg-white max-w-md w-full p-12 shadow-xl text-center">
          <Loader2 className="w-12 h-12 text-goldAccent animate-spin mx-auto mb-6" />
          <h2 className="font-serif text-2xl text-deepNavy mb-2">
            {status === 'pending' ? 'Finalizing your reservation...' : 'Processing your payment...'}
          </h2>
          <p className="text-mutedGrey text-sm">Please do not refresh or close this page.</p>
        </div>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center p-6">
        <div className="bg-white max-w-md w-full p-12 shadow-xl text-center border-t-4 border-red-500">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-6" />
          <h2 className="font-serif text-2xl text-deepNavy mb-2">Payment Issue</h2>
          <p className="text-mutedGrey mb-8">We couldn't confirm your booking. Please try again.</p>
          <Link href="/" className="bg-deepNavy text-white py-4 px-8 uppercase text-xs font-bold tracking-widest">
            Return Home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center p-6">
      <div className="bg-white max-w-lg w-full p-12 shadow-xl border-t-4 border-goldAccent text-center">
        <div className="w-20 h-20 bg-deepNavy rounded-full flex items-center justify-center mx-auto mb-8 shadow-xl">
          <Check className="w-10 h-10 text-goldAccent" />
        </div>
        <h1 className="font-serif text-4xl text-deepNavy mb-6">
          You're going to {booking?.listing?.location || "your sanctuary"}!
        </h1>
        <p className="text-mutedGrey mb-10">Your reservation is confirmed. Get ready for an unforgettable stay.</p>
        <div className="space-y-4">
          <Link href="/dashboard" className="block w-full bg-deepNavy hover:bg-goldAccent text-white py-4 font-bold uppercase text-xs tracking-[0.2em]">
            View My Trips
          </Link>
          <Link href="/" className="block w-full py-4 font-bold uppercase text-xs tracking-[0.2em] text-deepNavy hover:text-goldAccent">
            Return Home
          </Link>
        </div>
      </div>
    </div>
  );
}