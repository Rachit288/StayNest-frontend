'use client'

import React, { useState, useEffect, useRef } from 'react';
import { loadStripe } from '@stripe/stripe-js';
import {
    Elements,
    PaymentElement,
    useStripe,
    useElements
} from '@stripe/react-stripe-js';
import { Loader2, Star } from 'lucide-react';
import { useParams, usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import toast from 'react-hot-toast';
import api from '@/lib/axios';
import Footer from '@/components/footer/Footer';
import Link from 'next/link';

// --- Configuration ---
// In a real app, use your environment variable: process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!);
// --- Components ---

// 1. Order Summary Component (The "Receipt" view)
const OrderSummary = ({ listing, dates, priceBreakdown }: any) => {
    if (!listing) return <div className="animate-pulse bg-gray-100 h-64 rounded-lg"></div>;
    return (
        <div className="bg-white p-6 md:p-8 border border-gray-200 shadow-[0_10px_40px_rgba(10,26,47,0.08)] sticky top-24">
            <h2 className="font-serif text-2xl text-deepNavy mb-6">Booking Summary</h2>

            {/* Property Snippet */}
            <div className="flex gap-4 mb-6 pb-6 border-b border-gray-100">
                <div className="w-24 h-24 relative rounded-lg overflow-hidden shrink-0 bg-gray-100">
                    <img
                        src={listing.image.url}
                        alt={listing.title}
                        className="w-full h-full object-cover"
                    />
                </div>
                <div>
                    <span className="text-[10px] font-bold uppercase tracking-widest text-[#6A6A6A]">Sanctuary</span>
                    <h3 className="font-serif text-lg text-deepNavy leading-tight mb-1">{listing.title}</h3>
                    <div className="flex items-center gap-1 text-sm text-deepNavy">
                        <Star size={12} className="text-goldAccent fill-goldAccent" />
                        <span>5.0</span>
                        <span className="text-[#6A6A6A]">(New)</span>
                    </div>
                </div>
            </div>

            {/* Trip Details */}
            <div className="mb-6 pb-6 border-b border-gray-100">
                <h3 className="font-bold text-deepNavy text-sm mb-4">Your Trip</h3>
                <div className="flex justify-between mb-3">
                    <span className="text-[#6A6A6A] text-sm">Dates</span>
                    <span className="text-deepNavy text-sm font-medium">
                        {new Date(dates.start).toLocaleDateString()} – {new Date(dates.end).toLocaleDateString()}
                    </span>
                </div>
                <div className="flex justify-between">
                    <span className="text-[#6A6A6A] text-sm">Guests</span>
                    <span className="text-deepNavy text-sm font-medium">{dates.guests} Adults</span>
                </div>
            </div>

            {/* Price Breakdown */}
            <div className="space-y-3 mb-6">
                <h3 className="font-bold text-deepNavy text-sm mb-2">Price Details</h3>
                <div className="flex justify-between text-[#6A6A6A] text-sm">
                    <span>₹{listing.price.toLocaleString()} x {priceBreakdown.nights} nights</span>
                    <span>₹{priceBreakdown.subtotal.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-[#6A6A6A] text-sm">
                    <span>Service fee (4%)</span>
                    <span>₹{priceBreakdown.serviceFee.toLocaleString()}</span>
                </div>
            </div>

            {/* Total */}
            <div className="border-t border-gray-200 pt-4 flex justify-between items-center">
                <span className="font-serif text-lg text-deepNavy">Total (INR)</span>
                <span className="font-serif text-2xl text-deepNavy font-bold">₹{priceBreakdown.total.toLocaleString()}</span>
            </div>
        </div>
    );
};

// 2. The Payment Form (Inside Elements Provider)
const CheckoutForm = ({ amount, bookingId }: { amount: number, bookingId: string }) => {
    const stripe = useStripe();
    const elements = useElements();
    const router = useRouter();

    const [message, setMessage] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!stripe || !elements) {
            // Stripe.js has not yet loaded.
            return;
        }

        setIsLoading(true);
        setMessage(null);

        const { error, paymentIntent } = await stripe.confirmPayment({
            elements,
            confirmParams: {
                // Make sure to change this to your actual return URL
                return_url: `${window.location.origin}/book/success`,
            },
            redirect: 'if_required',
        });

        if (error) {
            setMessage(error.message || "Payment failed.");
            setIsLoading(false);

            const params = new URLSearchParams({
                error_message: error.message || "Payment was declined.",
                error_code: error.code || "payment_error"
            });
            router.push(`/book/failure?${params.toString()}`);
        } else if (paymentIntent) {
            router.push(`/book/success?bookingId=${bookingId}&redirect_status=succeeded`);
        }

        setIsLoading(false);
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-8">
            {/* 1. Payment Method */}
            <section>
                <div className="flex justify-between items-center mb-6">
                    <h2 className="font-serif text-2xl text-deepNavy">Pay with</h2>
                    <div className="flex gap-2">
                        <i className="fa-brands fa-cc-visa text-2xl text-deepNavy"></i>
                        <i className="fa-brands fa-cc-mastercard text-2xl text-deepNavy"></i>
                        <i className="fa-brands fa-cc-amex text-2xl text-deepNavy"></i>
                    </div>
                </div>

                {/* Stripe Element Container */}
                <div className="p-1">
                    <PaymentElement id="payment-element" options={{ layout: "tabs" }} />
                </div>
            </section>

            {/* 2. Cancellation Policy */}
            <section className="py-6 border-y border-gray-100">
                <h3 className="font-bold text-deepNavy mb-2">Cancellation Policy</h3>
                <p className="text-[#6A6A6A] text-sm leading-relaxed">
                    Free cancellation for 48 hours. Cancel before Oct 7 for a partial refund.
                    <a href="#" className="underline font-medium text-deepNavy ml-1">Learn more</a>
                </p>
            </section>

            {/* 3. Confirm Button */}
            <button
                disabled={isLoading || !stripe || !elements}
                id="submit"
                className="w-full bg-deepNavy text-white py-4 font-bold uppercase text-xs tracking-[0.2em] hover:bg-goldAccent hover:text-deepNavy transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex justify-center items-center gap-2"
            >
                {isLoading ? (
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                ) : (
                    "Confirm and Pay"
                )}
            </button>

            {/* Error Message */}
            {message && (
                <div id="payment-message" className="bg-red-50 text-red-800 text-sm p-4 rounded border border-red-100">
                    {message}
                </div>
            )}

            <div className="flex items-center justify-center gap-2 text-[#6A6A6A] text-xs mt-4">
                <i className="fa-solid fa-lock"></i>
                <span>Payments are secure and encrypted</span>
            </div>
        </form>
    );
};

// --- Main Page Component ---
export default function CheckoutContent() {
    const { id } = useParams();
    const searchParams = useSearchParams();
    const router = useRouter();
    const { user, loading: authLoading } = useAuth();
    const pathname = usePathname();
    // Query Params
    const checkInParam = searchParams.get('checkIn');
    const checkOutParam = searchParams.get('checkOut');
    const guestParam = searchParams.get('guests') || '2';

    // State
    const [clientSecret, setClientSecret] = useState("");
    const [listing, setListing] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [bookingId, setBookingId] = useState("");
    const hasInitiated = useRef(false);

    // In a real app, fetch the PaymentIntent client secret from your backend
    useEffect(() => {
        // 1. Wait for Auth
        if (authLoading) return;

        // 2. Auth Check
        if (!user) {
            toast.error("Please log in to complete your booking.");
            // Redirect to Login, but remember to come back here
            const currentPath = `/book/${id}?${searchParams.toString()}`;
            router.push(`/login?from=${encodeURIComponent(currentPath)}`);
            return;
        }

        if (!checkInParam || !checkOutParam) {
            toast.error("Invalid dates.");
            router.push(`/listings/${id}`);
            return;
        }

        if (hasInitiated.current) return; // Stop if already ran
        hasInitiated.current = true;

        const initializeBooking = async () => {
            try {
                // 1. Fetch Listing Details (for UI)
                const listingRes = await api.get(`/listings/${id}`);
                const listingData = listingRes.data.listing;

                const ownerId = typeof listingData.owner === 'object' ? listingData.owner._id : listingData.owner;
                if (user._id === ownerId) {
                    toast.error("You cannot book your own sanctuary.");
                    router.push(`/listings/${id}`);
                    return;
                }

                setListing(listingData);

                // 2. Initiate Booking (Get Payment Intent)
                const bookingRes = await api.post(`/bookings/initiate/${id}`, {
                    startDate: checkInParam,
                    endDate: checkOutParam,
                    guestCount: parseInt(guestParam)
                });

                setClientSecret(bookingRes.data.clientSecret);
                setBookingId(bookingRes.data.bookingId);
            } catch (err: any) {
                console.error(err);
                const msg = err.response?.data?.message || "Booking failed.";
                setError(msg);
                toast.error(msg);

                if (err.response?.status === 403 && err.response?.data?.error === "self_booking_not_allowed") {
                    toast.error("You cannot book your own sanctuary.");
                    router.push(`/listings/${id}`);
                    return;
                }

                // If dates blocked, go back
                if (err.response?.status === 409) {
                    setTimeout(() => router.push(`/listings/${id}`), 2000);
                }
                hasInitiated.current = false;
            } finally {
                setLoading(false);
            }
        };

        if (user !== undefined) { // Wait for auth check
            if (!user) {
                router.push(`/login?from=${encodeURIComponent(pathname)}`);
            } else {
                initializeBooking();
            }
        }
    }, [id, user, authLoading, checkInParam, checkOutParam]);

    const calculateBreakdown = () => {
        if (!listing || !checkInParam || !checkOutParam) return { nights: 0, subtotal: 0, serviceFee: 0, total: 0 };
        const start = new Date(checkInParam);
        const end = new Date(checkOutParam);
        const nights = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
        const subtotal = nights * listing.price;
        const serviceFee = Math.round(subtotal * 0.04);
        return { nights, subtotal, serviceFee, total: subtotal + serviceFee };
    };

    const breakdown = calculateBreakdown();

    if (authLoading || loading) return <div className="h-screen flex items-center justify-center bg-[#FAFAFA]"><Loader2 className="animate-spin w-8 h-8 text-goldAccent" /></div>;

    if (error) return (
        <div className="h-screen flex flex-col items-center justify-center">
            <h2 className="text-xl font-serif text-deepNavy mb-4">Unable to proceed</h2>
            <p className="text-red-500 mb-4">{error}</p>
            <button onClick={() => router.back()} className="underline">Go Back</button>
        </div>
    )

    // Appearance customization for Stripe Elements to match Roam theme
    const appearance = {
        theme: 'stripe' as const,
        variables: {
            colorPrimary: '#0A1A2F',
            colorBackground: '#ffffff',
            colorText: '#0A1A2F',
            colorDanger: '#df1b41',
            fontFamily: '"Plus Jakarta Sans", sans-serif',
            spacingUnit: '4px',
            borderRadius: '8px',
        },
        rules: {
            '.Input': {
                border: '1px solid #e5e7eb',
                paddingTop: '12px',
                paddingBottom: '12px',
            },
            '.Input:focus': {
                border: '1px solid #0A1A2F',
                boxShadow: 'none',
            }
        }
    };

    const options = {
        clientSecret,
        appearance,
    };

    return (
        <div className="bg-[#FAFAFA] font-sans text-deepNavy min-h-screen selection:bg-goldAccent selection:text-white">

            {/* External Scripts & Styles */}
            <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,600;1,400&family=Plus+Jakarta+Sans:wght@300;400;500;600&display=swap" rel="stylesheet" />
            <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css" />

            {/* Header */}
            <header className="bg-white border-b border-gray-200 h-20 flex items-center sticky top-0 z-50">
                <div className="container mx-auto px-6 lg:px-12 flex justify-between items-center">
                    <Link href="/" className="font-serif text-2xl font-bold tracking-wider hover:text-goldAccent transition-colors">
                        StayNest<span className="text-goldAccent">.</span>
                    </Link>
                    <div className="text-xs font-bold uppercase tracking-widest text-[#6A6A6A] flex items-center gap-2">
                        Secure Checkout <i className="fa-solid fa-lock text-goldAccent"></i>
                    </div>
                </div>
            </header>

            {/* Main Content */}
            <main className="container mx-auto px-6 lg:px-12 py-12">
                <div className="flex flex-col-reverse lg:flex-row gap-12 lg:gap-24">

                    {/* Left Column: Payment Form */}
                    <div className="lg:w-1/2">

                        {/* Header */}
                        <div className="mb-10">
                            <button className="flex items-center gap-2 text-sm text-deepNavy font-bold mb-6 hover:underline">
                                <i className="fa-solid fa-chevron-left text-xs"></i> Return to Listing
                            </button>
                            <h1 className="font-serif text-4xl text-deepNavy mb-2">Confirm and pay</h1>
                            <p className="text-[#6A6A6A]">You won&apos;t be charged until you review this request.</p>
                        </div>

                        {/* Render Stripe if clientSecret exists, else show Loading/Placeholder */}
                        {(clientSecret && bookingId) ? (
                            <Elements options={options} stripe={stripePromise}>
                                <CheckoutForm amount={breakdown.total} bookingId={bookingId} />
                            </Elements>
                        ) : (
                            <div className="bg-white p-12 border border-gray-200 text-center rounded-lg">
                                <div className="w-12 h-12 border-4 border-deepNavy border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                                <h3 className="font-serif text-xl mb-2">Initializing Secure Gateway</h3>
                                <p className="text-[#6A6A6A] text-sm">Connecting to Stripe...</p>
                            </div>
                        )}
                    </div>

                    {/* Right Column: Sticky Summary */}
                    <div className="lg:w-1/2 lg:pl-12">
                        <OrderSummary listing={listing}
                            dates={{ start: checkInParam!, end: checkOutParam!, guests: guestParam }}
                            priceBreakdown={breakdown} />
                    </div>

                </div>
            </main>

            <Footer variant='minimal' />
        </div>
    );
}