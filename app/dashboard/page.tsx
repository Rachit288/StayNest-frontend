'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import api from '@/lib/axios';
import { useAuth } from '@/context/AuthContext';
import { Listing, Booking } from '@/types';
import {
    Briefcase, Home, Heart, Sparkles, MapPin,
    Calendar, Loader2, Plus, ChevronLeft, ChevronRight,
    Edit, Trash2, Star, CheckCircle, Clock,
    XCircle
} from 'lucide-react';
import toast from 'react-hot-toast';
import Footer from '@/components/footer/Footer';

// ... Interfaces ...
interface ListingsPagination {
    page: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
}

interface DashboardState {
    bookings: Booking[];
    listings: Listing[];
    watchlist: Listing[];
    recommendations: Listing[]; 
    listingsPagination: ListingsPagination | null;
}

export default function DashboardPage() {
    const { user, loading: authLoading } = useAuth();    
    const router = useRouter();

    const [activeTab, setActiveTab] = useState<'trips' | 'listings' | 'watchlist' | 'ai'>('trips');
    const [bookingFilter, setBookingFilter] = useState<'confirmed' | 'pending' | 'cancelled'>('confirmed');

    const [data, setData] = useState<DashboardState>({
        bookings: [],
        listings: [],
        watchlist: [],
        recommendations: [],
        listingsPagination: null
    });
    const [loading, setLoading] = useState(true);
    const [listingsPage, setListingsPage] = useState(1);
    const LISTINGS_LIMIT = 15;

    useEffect(() => {
        if (!user || authLoading) return;

        const fetchDashboard = async () => {
            try {
                const [bookingRes, watchlistRes, aiRes] = await Promise.allSettled([
                    api.get('/users/bookings'),
                    api.get('/users/watchlist'),
                    api.get('/users/recommendations'),
                ]);

                setData(prev => ({
                    ...prev,
                    bookings: bookingRes.status === 'fulfilled' ? bookingRes.value.data.bookings : [],
                    watchlist: watchlistRes.status === 'fulfilled' ? watchlistRes.value.data.watchlist : [],
                    recommendations: aiRes.status === 'fulfilled' 
                        ? aiRes.value.data.recommendations.map((rec: any) => ({
                            ...rec,
                            _id: rec.id, 
                            image: typeof rec.image === 'string' ? { url: rec.image } : rec.image
                        })) 
                        : []
                }));
            } catch (err) {
                console.error(err);
                toast.error("Could not load your travel portfolio.");
            } finally {
                setLoading(false);
            }
        };

        fetchDashboard();
    }, [user, authLoading]);

    useEffect(() => {
        if (!user || activeTab !== 'listings') return;
        const fetchListings = async () => {
            try {
                const res = await api.get('/users/listings', {
                    params: { page: listingsPage, limit: LISTINGS_LIMIT }
                });
                setData(prev => ({
                    ...prev,
                    listings: res.data.listings,
                    listingsPagination: res.data.pagination
                }));
            } catch (err) {
                console.error(err);
                toast.error('Failed to load listings.');
            }
        };
        fetchListings();
    }, [user, activeTab, listingsPage]);

    // --- Helper Functions ---
    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'confirmed': return 'bg-green-100 text-green-800 border-green-200';
            case 'pending': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
            case 'cancelled': return 'bg-red-100 text-red-800 border-red-200';
            default: return 'bg-gray-100 text-gray-800';
        }
    };

    const handleCancelBooking = async (bookingId: string, e: React.MouseEvent) => {
        e.stopPropagation(); // Stop clicking through to the details page
        if (!confirm("Are you sure you want to cancel this booking? This action cannot be undone.")) return;

        try {
            await api.put(`/bookings/${bookingId}/cancel`);
            
            // Update UI immediately without refresh
            setData(prev => ({
                ...prev,
                bookings: prev.bookings.map(b => 
                    b._id === bookingId ? { ...b, status: 'cancelled' } : b
                )
            }));
            
            toast.success("Booking cancelled successfully.");
        } catch (err: any) {
            console.error(err);
            toast.error(err.response?.data?.message || "Failed to cancel booking.");
        }
    };

    const handleDelete = async (id: string, e: React.MouseEvent) => {
        e.stopPropagation(); // Prevents clicking the card when deleting
        if (!confirm("Are you sure you want to permanently delete this listing? This action cannot be undone.")) return;
        try {
            await api.delete(`/listings/${id}`);
            setData(prev => ({...prev, listings: prev.listings.filter(l => l._id !== id)}));
            toast.success("Listing deleted successfully.");
        } catch (err) {
            console.error(err);
            toast.error("Failed to delete listing.");
        }
    };

    // --- Combined Loading State ---
    if (authLoading || loading) {
        return (
            <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center">
                <Loader2 className="w-12 h-12 text-goldAccent animate-spin" />
            </div>
        );
    }

    if (!user || !data) return null;

    const filteredBookings = data.bookings.filter(b => b.status === bookingFilter);

    return (
        <>
            <div className="min-h-screen bg-[#FAFAFA] font-sans text-deepNavy selection:bg-goldAccent selection:text-white flex flex-col">
                <main className="flex-1 container mx-auto px-6 py-12 lg:px-12 pt-24">
                    
                    {/* Header */}
                    <header className="mb-12">
                        <h1 className="font-serif text-4xl md:text-5xl text-deepNavy mb-4">
                            Welcome back, {user.username}.
                        </h1>
                        <p className="text-mutedGrey text-lg font-light">Manage your journeys and discover your next escape.</p>
                    </header>

                    {/* Tabs */}
                    <div className="flex flex-wrap gap-8 border-b border-gray-200 mb-10 overflow-x-auto no-scrollbar">
                        <button onClick={() => setActiveTab('trips')} className={`pb-4 text-sm font-bold uppercase tracking-widest transition-all whitespace-nowrap flex items-center gap-2 ${activeTab === 'trips' ? 'border-b-2 border-deepNavy text-deepNavy' : 'text-mutedGrey hover:text-deepNavy border-transparent'}`}>
                            <Briefcase size={16} /> My Trips
                        </button>
                        <button onClick={() => setActiveTab('listings')} className={`pb-4 text-sm font-bold uppercase tracking-widest transition-all whitespace-nowrap flex items-center gap-2 ${activeTab === 'listings' ? 'border-b-2 border-deepNavy text-deepNavy' : 'text-mutedGrey hover:text-deepNavy border-transparent'}`}>
                            <Home size={16} /> My Listings
                        </button>
                        <button onClick={() => setActiveTab('watchlist')} className={`pb-4 text-sm font-bold uppercase tracking-widest transition-all whitespace-nowrap flex items-center gap-2 ${activeTab === 'watchlist' ? 'border-b-2 border-deepNavy text-deepNavy' : 'text-mutedGrey hover:text-deepNavy border-transparent'}`}>
                            <Heart size={16} /> Watchlist
                        </button>
                        <button onClick={() => setActiveTab('ai')} className={`pb-4 text-sm font-bold uppercase tracking-widest transition-all whitespace-nowrap flex items-center gap-2 ${activeTab === 'ai' ? 'border-b-2 border-goldAccent text-deepNavy' : 'text-mutedGrey hover:text-goldAccent border-transparent'}`}>
                            <Sparkles size={16} className="text-goldAccent" /> AI Curated
                        </button>
                    </div>

                    {/* --- TAB CONTENT: MY TRIPS --- */}
                    {activeTab === 'trips' && (
                        <div className="animate-fade-in-up">
                            
                            {/* Booking Filters */}
                            <div className="flex items-center gap-4 mb-8">
                                <button onClick={() => setBookingFilter('confirmed')} className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider transition-all border ${bookingFilter === 'confirmed' ? 'bg-deepNavy text-white border-deepNavy' : 'bg-white text-gray-500 border-gray-200 hover:border-deepNavy'}`}>
                                    <CheckCircle size={14} /> Confirmed
                                </button>
                                <button onClick={() => setBookingFilter('pending')} className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider transition-all border ${bookingFilter === 'pending' ? 'bg-yellow-100 text-yellow-800 border-yellow-200' : 'bg-white text-gray-500 border-gray-200 hover:border-yellow-400'}`}>
                                    <Clock size={14} /> Pending
                                </button>
                                <button onClick={() => setBookingFilter('cancelled')} className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider transition-all border ${bookingFilter === 'cancelled' ? 'bg-red-100 text-red-800 border-red-200' : 'bg-white text-gray-500 border-gray-200 hover:border-red-400'}`}>
                                    <XCircle size={14} /> Cancelled
                                </button>
                            </div>

                            {filteredBookings.length > 0 ? (
                                <div className="grid grid-cols-1 gap-6">
                                    {filteredBookings.map((booking) => (
                                        <div 
                                            key={booking._id} 
                                            onClick={() => router.push(`/listings/${booking.listing._id}`)}
                                            className="bg-white border border-gray-200 p-6 flex flex-col md:flex-row gap-6 shadow-sm hover:shadow-md transition-shadow group cursor-pointer"
                                        >
                                            <div className="w-full md:w-48 h-32 overflow-hidden bg-gray-100 relative">
                                                <img src={booking.listing.image.url} alt={booking.listing.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                                            </div>
                                            <div className="flex-1 flex flex-col justify-between">
                                                <div>
                                                    <div className="flex justify-between items-start">
                                                        <h3 className="font-serif text-xl text-deepNavy">{booking.listing.title}</h3>
                                                        <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${getStatusColor(booking.status)}`}>{booking.status}</span>
                                                    </div>
                                                    <p className="text-mutedGrey text-sm mt-1 flex items-center gap-1"><MapPin size={12} /> {booking.listing.location}</p>
                                                </div>
                                                <div className="flex justify-between items-end mt-4">
                                                    <div className="text-sm">
                                                        <span className="block font-bold text-deepNavy uppercase text-xs tracking-widest mb-1">Dates</span>
                                                        <span className="text-mutedGrey font-serif flex items-center gap-2"><Calendar size={12} /> {formatDate(booking.startDate)} — {formatDate(booking.endDate)}</span>
                                                    </div>
                                                    
                                                    <div className="flex items-center gap-4">
                                                        {/* ✅ Cancel Button (Only visible if NOT cancelled) */}
                                                        {booking.status !== 'cancelled' && (
                                                            <button 
                                                                onClick={(e) => handleCancelBooking(booking._id, e)}
                                                                className="px-3 py-1 text-xs font-bold text-red-600 uppercase tracking-wider border border-red-200 rounded hover:bg-red-50 transition-colors"
                                                            >
                                                                Cancel
                                                            </button>
                                                        )}

                                                        <div className="text-right">
                                                            <span className="block font-bold text-deepNavy uppercase text-xs tracking-widest mb-1">Total</span>
                                                            <span className="text-deepNavy font-serif font-bold flex items-center gap-1 justify-end">₹{booking.totalPrice.toLocaleString('en-IN')}</span>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-center py-20 bg-white border border-gray-100 border-dashed rounded-lg">
                                    <Briefcase className="w-12 h-12 text-goldAccent mx-auto mb-4 opacity-50" />
                                    <h3 className="font-serif text-xl text-deepNavy">No {bookingFilter} trips</h3>
                                    <Link href="/" className="text-xs font-bold uppercase tracking-widest text-deepNavy border-b border-deepNavy hover:text-goldAccent hover:border-goldAccent transition-all pb-1 mt-4 inline-block">Browse Collections</Link>
                                </div>
                            )}
                        </div>
                    )}

                    {/* --- TAB CONTENT: MY LISTINGS (Fixed Layout + Hydration) --- */}
                    {activeTab === 'listings' && (
                        <div className="animate-fade-in-up">
                             <div className="flex justify-end mb-6">
                                <Link href="/create" className="group inline-flex items-center gap-2 bg-deepNavy text-white px-6 py-3 text-xs font-bold uppercase tracking-widest rounded-md shadow-md transition-all duration-300 hover:bg-goldAccent hover:text-deepNavy hover:-translate-y-0.5">
                                    <Plus size={14} className="group-hover:rotate-90 transition-transform duration-300" /> Create Listing
                                </Link>
                            </div>
                            {data.listings.length > 0 ? (
                                <>
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                                        {data.listings.map((listing) => (
                                            // --- FIX: Using DIV with router.push() to allow nested buttons ---
                                            <div 
                                                key={listing._id} 
                                                onClick={() => router.push(`/listings/${listing._id}`)}
                                                className="bg-white border border-gray-200 p-6 rounded-lg shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:border-goldAccent cursor-pointer group"
                                            >
                                                <div className="relative h-48 overflow-hidden">
                                                    <img src={listing.image.url} alt={listing.title} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
                                                    <div className="absolute top-4 right-4 bg-white/90 backdrop-blur-md px-3 py-1 text-xs font-bold text-deepNavy shadow-sm">
                                                        ₹{listing.price.toLocaleString()}/night
                                                    </div>
                                                </div>
                                                <div className="pt-6">
                                                    <h3 className="font-serif text-xl text-deepNavy mb-1 truncate">{listing.title}</h3>
                                                    <p className="text-mutedGrey text-xs uppercase tracking-widest mb-4 flex items-center gap-1">
                                                        <MapPin size={12} /> {listing.location}
                                                    </p>

                                                    {/* Rating Metrics */}
                                                    <div className="flex items-center justify-between bg-gray-50 p-3 rounded-lg mb-4">
                                                        <div className="flex items-center gap-2">
                                                            <Star size={16} className="text-goldAccent fill-goldAccent" />
                                                            <span className="font-bold text-deepNavy">{listing.averageRating ? listing.averageRating.toFixed(2) : "New"}</span>
                                                        </div>
                                                        <span className="text-xs text-gray-500">{listing.totalReviews || 0} Reviews</span>
                                                    </div>

                                                    <div className="flex gap-2 border-t border-gray-100 pt-4">
                                                        {/* Edit Button (Stop Propagation) */}
                                                        <Link 
                                                            href={`/listings/${listing._id}/edit`} 
                                                            onClick={(e) => e.stopPropagation()} 
                                                            className="flex-1 flex items-center justify-center gap-2 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 rounded-md transition-colors"
                                                        >
                                                            <Edit size={14} /> Edit
                                                        </Link>
                                                        
                                                        {/* Delete Button (Stop Propagation) */}
                                                        <button 
                                                            onClick={(e) => handleDelete(listing._id, e)} 
                                                            className="flex-1 flex items-center justify-center gap-2 py-2 text-sm font-medium text-red-600 hover:bg-red-50 rounded-md transition-colors"
                                                        >
                                                            <Trash2 size={14} /> Delete
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                     {/* Pagination Controls */}
                                     {data.listingsPagination && (
                                        <div className="flex justify-center items-center gap-6 mt-12">
                                            <button className="p-3 rounded-full border border-gray-300 bg-white shadow-sm hover:shadow-lg disabled:opacity-30" disabled={!data.listingsPagination.hasPrev} onClick={() => setListingsPage(p => p - 1)}>
                                                <ChevronLeft className="w-5 h-5 text-deepNavy" />
                                            </button>
                                            <span className="px-4 py-2 text-xs font-bold uppercase tracking-widest bg-white border border-gray-200 rounded-full shadow-sm">
                                                Page {data.listingsPagination.page} of {data.listingsPagination.totalPages}
                                            </span>
                                            <button disabled={!data.listingsPagination.hasNext} onClick={() => setListingsPage(p => p + 1)} className="p-3 rounded-full border border-gray-300 bg-white shadow-sm hover:shadow-lg disabled:opacity-30">
                                                <ChevronRight className="w-5 h-5 text-deepNavy" />
                                            </button>
                                        </div>
                                    )}
                                </>
                            ) : (
                                <div className="text-center py-20 bg-white border border-gray-100 border-dashed rounded-lg">
                                    <Home className="w-12 h-12 text-goldAccent mx-auto mb-4 opacity-50" />
                                    <h3 className="font-serif text-xl text-deepNavy">No listings found</h3>
                                </div>
                            )}
                        </div>
                    )}

                    {/* --- TAB CONTENT: WATCHLIST --- */}
                    {activeTab === 'watchlist' && (
                        <div className="animate-fade-in-up">
                            {data.watchlist.length > 0 ? (
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                                    {data.watchlist.map((listing) => (
                                        <Link href={`/listings/${listing._id}`} key={listing._id} className="group cursor-pointer">
                                            <div className="relative aspect-square overflow-hidden bg-gray-200 mb-4 shadow-sm">
                                                <img src={listing.image.url} alt={listing.title} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
                                                <div className="absolute top-3 right-3 z-10"><Heart className="fill-red-500 text-red-500 drop-shadow-md" /></div>
                                            </div>
                                            <h3 className="font-serif text-xl text-deepNavy group-hover:text-goldAccent transition-colors">{listing.title}</h3>
                                            <p className="text-mutedGrey text-sm mt-1">{listing.location}</p>
                                        </Link>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-center py-20 bg-white border border-gray-100 border-dashed rounded-lg">
                                    <Heart className="w-12 h-12 text-goldAccent mx-auto mb-4 opacity-50" />
                                    <h3 className="font-serif text-xl text-deepNavy">Your watchlist is empty</h3>
                                    <p className="text-mutedGrey">Save properties you love to find them easily later.</p>
                                </div>
                            )}
                        </div>
                    )}

                    {/* --- TAB CONTENT: AI RECOMMENDATIONS --- */}
                    {activeTab === 'ai' && (
                        <div className="animate-fade-in-up">
                            <div className="mb-8 flex items-center gap-3">
                                <div className="w-10 h-10 bg-linear-to-br from-deepNavy to-goldAccent rounded-lg flex items-center justify-center text-white shadow-lg">
                                    <Sparkles size={20} />
                                </div>
                                <div>
                                    <h2 className="font-serif text-2xl text-deepNavy">Curated For You</h2>
                                    <p className="text-xs text-mutedGrey uppercase tracking-widest">Based on your viewing history & style</p>
                                </div>
                            </div>

                            {data.recommendations.length > 0 ? (
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                                    {data.recommendations.map((listing, index) => {
                                        const listingId = listing._id || (listing as any).id; 
                                        if (!listingId) return null;

                                        return (
                                            <Link 
                                                href={`/listings/${listingId}`} 
                                                key={listingId} 
                                                className="group cursor-pointer relative" 
                                                style={{ animationDelay: `${index * 100}ms` }}
                                            >
                                                <div className="absolute top-0 left-0 bg-goldAccent text-deepNavy text-[10px] font-bold px-3 py-1 z-20 uppercase tracking-widest shadow-md">
                                                    AI Match 9{8 - index} %
                                                </div>
                                                <div className="relative aspect-[4/5] overflow-hidden bg-gray-200 mb-4 shadow-sm">
                                                    <img 
                                                        src={listing.image?.url || (listing.image as any)} 
                                                        alt={listing.title} 
                                                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110 grayscale group-hover:grayscale-0" 
                                                    />
                                                    <div className="absolute inset-0 bg-gradient-to-t from-deepNavy via-transparent to-transparent opacity-60"></div>
                                                    <div className="absolute bottom-4 left-4 text-white">
                                                        <h3 className="font-serif text-xl leading-tight mb-1 truncate pr-4">
                                                            {listing.title.replace('Title: ', '')}
                                                        </h3>
                                                        <p className="text-xs uppercase tracking-widest opacity-80">{listing.location || 'Featured'}</p>
                                                    </div>
                                                </div>
                                            </Link>
                                        );
                                    })}
                                </div>
                            ) : (
                                <div className="text-center py-16 bg-[#F4ECD8]/20 border border-goldAccent/20 rounded-lg">
                                    <Sparkles className="w-8 h-8 text-goldAccent mx-auto mb-2" />
                                    <p className="font-serif text-deepNavy text-lg">Our AI is learning your style.</p>
                                </div>
                            )}
                        </div>
                    )}
                </main>
            </div>
            <Footer />
        </>
    );
}