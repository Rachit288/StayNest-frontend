'use client'

import React, { useState, useEffect, useRef } from 'react';
import { useParams, usePathname, useRouter } from 'next/navigation';
import api from '@/lib/axios';
import { useAuth } from '@/context/AuthContext';
import { Listing } from '@/types';
import {
  MapPin, Star, Heart, Share2, X, Check, Loader2, Info,
  MoveRight,
  MoveLeft,
  Edit,
  Trash2,
  MessageCircle,
  Plus
} from 'lucide-react';
import "react-datepicker/dist/react-datepicker.css";
import toast from 'react-hot-toast';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import DateRangePicker from '@/components/DateRangePicker';
import Footer from '@/components/footer/Footer';
import ChatWidget from '@/components/ChatWidget';

// Helper type for Booking Dates
interface DateRange {
  startDate: string;
  endDate: string;
}

const ListingMap = dynamic(() => import('@/components/ListingMap'), {
  ssr: false,
  loading: () => <div className="w-full h-full bg-creamWhite animate-pulse" />
});

export default function PropertyPage() {
  const { id } = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const pathname = usePathname();

  // --- Backend Data States ---
  const [data, setData] = useState<{ listing: Listing; recommendations: any[] } | null>(null);
  const [loading, setLoading] = useState(true);

  // --- UI & Interaction States ---
  const [heroImage, setHeroImage] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedStart, setSelectedStart] = useState<Date | null>(null);
  const [selectedEnd, setSelectedEnd] = useState<Date | null>(null);
  const [guests, setGuests] = useState(1);
  const [pricing, setPricing] = useState({ nights: 0, subtotal: 0, fee: 0, total: 0 });
  const [bookingLoading, setBookingLoading] = useState(false);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [bookedDates, setBookedDates] = useState<Date[]>([]); // Dates to disable

  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [newReviewRating, setNewReviewRating] = useState(5);
  const [newReviewComment, setNewReviewComment] = useState("");
  const [reviewSubmitting, setReviewSubmitting] = useState(false);

  const [isDeleting, setIsDeleting] = useState(false);
  const [deletingReviewId, setDeletingReviewId] = useState<string | null>(null);

  const galleryRef = useRef<HTMLDivElement>(null);
  const SERVICE_FEE_PERCENT = 0.04;

  // --- 1. Fetch Data ---
  useEffect(() => {
    const fetchAll = async () => {
      try {
        const response = await api.get(`/listings/${id}`);
        const result = await response.data;
        setData(result);
        setHeroImage(result.listing.image.url);
        setLoading(false);

        // Check if item is already in watchlist if user exists
        // (Assuming your backend user object includes a watchlist array of IDs)
        if (user && (user as any).watchlist?.includes(id)) {
          setIsWishlisted(true);
        }

        const bookingRes = await api.get(`/bookings/listing/${id}`);
        const ranges: DateRange[] = bookingRes.data;

        // Convert ranges to a flat array of disabled dates
        const disabledDates: Date[] = [];
        ranges.forEach((range) => {
          const current = new Date(range.startDate);
          const end = new Date(range.endDate);
          while (current <= end) {
            disabledDates.push(new Date(current));
            current.setDate(current.getDate() + 1);
          }
        });
        setBookedDates(disabledDates);

        // --- TRACK HISTORY ---
        if (user) {
          api.post('/users/history', { listingId: id }).catch(() => {
            console.log("History update failed silently");
          });
        }

      } catch (err) {
        console.error("Fetch error:", err);
        toast.error("Sanctuary not found.");
        router.push('/');
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, [id, user, router]);

  useEffect(() => {
    if (selectedStart && selectedEnd && data?.listing) {
      const nights = Math.ceil(Math.abs(selectedEnd.getTime() - selectedStart.getTime()) / (1000 * 60 * 60 * 24));
      const subtotal = nights * data.listing.price;
      const fee = Math.round(subtotal * SERVICE_FEE_PERCENT);
      setPricing({ nights, subtotal, fee, total: subtotal + fee });
    }
  }, [selectedStart, selectedEnd, data]);

  const handleToggleWatchlist = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!user) {
      toast.error("Please sign in to save your favorites.", {
        icon: <Info className="text-goldAccent" />,
        duration: 3000
      });
      return router.push(`/login?from=${encodeURIComponent(pathname)}`);
    }

    try {
      const res = await api.post('/users/watchlist', { listingId: id });
      setIsWishlisted(res.data.action === 'added');
      toast.success(res.data.message);
    } catch (err) {
      toast.error("Failed to update watchlist.");
    }
  };

  const handleInitiateBooking = async () => {
    if (!user) {
      toast.error("Sign in to request a reservation.");
      return router.push(`/login?from=${encodeURIComponent(pathname)}`);
    }
    if (!selectedStart || !selectedEnd) return toast.error("Please select stay dates.");

    const overlaps = bookedDates.some(date =>
      date >= selectedStart && date <= selectedEnd
    );

    if (overlaps) {
      return toast.error("Selected range overlaps with an existing booking.");
    }
    // Smooth Transition: Show toast and delay slightly for visual comfort
    toast.loading("Preparing your sanctuary...", { duration: 1500 });

    // Store the selected range in sessionStorage or URL params for the checkout page
    const bookingParams = new URLSearchParams({
      checkIn: selectedStart.toISOString(),
      checkOut: selectedEnd.toISOString(),
      total: pricing.total.toString()
    });

    setTimeout(() => {
      router.push(`/book/${id}?${bookingParams.toString()}`);
    }, 800);
  };

  if (loading || !data) return <div className="h-screen flex items-center justify-center bg-creamWhite"><Loader2 className="animate-spin text-goldAccent" /></div>;

  // --- 3. Logic Handlers (Calendar & Pricing) ---
  const handleHeroImageChange = (url: string) => {
    const img = document.getElementById('hero-img');
    if (img) img.style.opacity = '0';
    setTimeout(() => {
      setHeroImage(url);
      if (img) img.style.opacity = '1';
    }, 300);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleChatWithHost = () => {
    if (!user) {
      toast.error("Please login to chat.");
      return router.push(`/login?from=${encodeURIComponent(pathname)}`);
    }
    if (!data) return;

    const ownerId = typeof data.listing.owner === 'object' ? (data.listing.owner as any)._id : data.listing.owner;

    if (user._id === ownerId) {
      toast.error("You cannot chat with yourself.");
      return;
    }

    // Redirect to inbox with userId param
    router.push(`/inbox?userId=${ownerId}`);
  };

  const handleDeleteListing = async () => {
    if (!confirm("Are you sure you want to permanently delete this listing? This action cannot be undone.")) return;

    setIsDeleting(true);
    try {
      await api.delete(`/listings/${id}`);
      toast.success("Listing deleted successfully.");
      router.push('/dashboard'); // Or host dashboard
    } catch (err) {
      console.error(err);
      toast.error("Failed to delete listing.");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleDeleteReview = async (reviewId: string) => {
    if (!confirm("Are you sure you want to delete this review?")) return;

    setDeletingReviewId(reviewId);
    try {
      // 1. Call API
      await api.delete(`/listings/${id}/reviews/${reviewId}`);

      // 2. Optimistic UI Update
      if (data) {
        const updatedReviews = data.listing.reviews.filter((r: any) => r._id !== reviewId);

        // Recalculate Rating logic (Approximate for UI speed)
        const deletedReview = data.listing.reviews.find((r: any) => r._id === reviewId);
        const oldRating = deletedReview ? deletedReview.rating : 0;
        const currentTotal = data.listing.totalReviews;
        const currentAvg = data.listing.averageRating;

        let newAvg = 0;
        if (currentTotal > 1) {
          newAvg = ((currentAvg * currentTotal) - oldRating) / (currentTotal - 1);
        }

        setData({
          ...data,
          listing: {
            ...data.listing,
            reviews: updatedReviews,
            averageRating: newAvg,
            totalReviews: currentTotal - 1
          }
        });
      }
      toast.success("Review deleted.");
    } catch (error) {
      toast.error("Failed to delete review.");
    } finally {
      setDeletingReviewId(null);
    }
  };

  const handleSubmitReview = async () => {
    if (!newReviewComment.trim()) return toast.error("Please write a comment.");

    setReviewSubmitting(true);
    try {
      const res = await api.post(`/listings/${id}/reviews`, {
        review: {
          rating: newReviewRating,
          comment: newReviewComment
        }
      });

      // Optimistically update the UI
      if (data) {
        const updatedListing = { ...data.listing };

        // Add new review to top of list
        updatedListing.reviews = [res.data.review, ...updatedListing.reviews];

        // Update stats from backend response or calculate locally
        updatedListing.averageRating = res.data.newAverage;
        updatedListing.totalReviews = res.data.totalReviews || (updatedListing.totalReviews + 1);

        setData({ ...data, listing: updatedListing });
      }

      toast.success("Review posted successfully!");
      setIsReviewModalOpen(false);
      setNewReviewComment("");
      setNewReviewRating(5);
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to post review");
    } finally {
      setReviewSubmitting(false);
    }
  };

  if (loading || !data) return <div className="h-screen flex items-center justify-center font-serif text-2xl italic">Loading Sanctuary...</div>;

  const { listing, recommendations } = data;

  const ownerId = typeof listing.owner === 'object' ? (listing.owner as any)._id : listing.owner;

  const isOwner = user ? user._id === ownerId : false;

  const renderStars = (rating: number) => {
    return (
      <div className="flex gap-0.5">
        {[...Array(5)].map((_, i) => (
          <Star
            key={i}
            size={14}
            className={`${i < Math.round(rating) ? "fill-goldAccent text-goldAccent" : "text-gray-300"}`}
          />
        ))}
      </div>
    );
  };

  return (
    <>
      <div className="bg-[#FAFAFA] font-sans text-deepNavy selection:bg-goldAccent selection:text-white min-h-screen">      <style>{`
        .fade-in-up { animation: fadeInUp 0.8s ease-out forwards; }
        @keyframes fadeInUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
        #hero-img { transition: opacity 0.5s ease-in-out; }
        .modal-overlay { background-color: rgba(10, 26, 47, 0.8); }
        .similar-card:hover .similar-overlay { opacity: 1; }
        .modal-z-index { z-index: 9999 !important; }
      `}</style>

        {/* Hero */}
        <header className="relative h-[90vh] w-full overflow-hidden">
          <img id="hero-img" src={heroImage} className="w-full h-full object-cover" alt="Hero" />
          <div className="absolute inset-0 bg-black/30 z-10" />

          <div className="absolute bottom-0 left-0 w-full z-20 p-8 md:p-16 bg-linear-to-t from-deepNavy via-transparent to-transparent">
            <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-end justify-between gap-6">
              <div className="animate-fade-in-up">
                <span className="text-goldAccent font-serif italic text-xl mb-4 block">Refined Living</span>
                <h1 className="font-serif text-5xl md:text-7xl text-white leading-tight mb-2">{listing.title}</h1>
                <div className="flex flex-col sm:flex-row sm:items-center gap-4 text-gray-200 text-lg font-light uppercase tracking-widest">
                  <p className="flex items-center gap-2">
                    <MapPin size={14} className="text-goldAccent" /> {listing.location}, {listing.country}
                  </p>
                  <span className="hidden sm:block text-goldAccent">•</span>
                  <div className="flex items-center gap-2">
                    <Star size={14} className="text-goldAccent fill-goldAccent" />
                    <span className="text-white font-bold">{listing.averageRating ? listing.averageRating.toFixed(2) : "New"}</span>
                    <span className="text-sm text-gray-300 normal-case tracking-normal">({listing.totalReviews || listing.reviews.length} reviews)</span>
                  </div>
                </div>
              </div>

              {/* --- VISIBLE HEART BUTTON --- */}
              <div className="flex gap-4 pointer-events-auto">
                <button
                  onClick={handleToggleWatchlist}
                  className={`p-4 rounded-full transition-all duration-300 border backdrop-blur-md ${isWishlisted ? 'bg-goldAccent border-goldAccent text-deepNavy' : 'bg-white/10 border-white/30 text-white hover:bg-white/20'}`}
                >
                  <Heart size={24} className={isWishlisted ? "fill-deepNavy" : ""} />
                </button>
              </div>
            </div>
          </div>
        </header>

        <main className="container mx-auto px-6 lg:px-16 py-16 grid grid-cols-1 lg:grid-cols-12 gap-16">
          <div className="lg:col-span-8 space-y-20">
            {/* Description */}
            <section>
              <div className="flex items-baseline gap-4 mb-8 border-b border-gray-200 pb-8">
                <span className="text-4xl font-serif italic text-goldAccent">"</span>
                <h2 className="font-serif text-3xl md:text-4xl text-deepNavy">
                  {listing.description.replace(/<br\s*\/?>/gi, ' ').split('.')[0]}.
                </h2>
              </div>

              <p className="text-[#6A6A6A] text-lg font-light leading-relaxed">
                {listing.description.replace(/<br\s*\/?>/gi, ' ')}
              </p>
            </section>

            {/* Gallery */}
            <section ref={galleryRef} className="space-y-4">
              <h3 className="font-serif text-2xl text-deepNavy">Visual Journey</h3>
              <div className="grid grid-cols-2 gap-4 w-full aspect-4/3 md:aspect-video">
                <div className="col-span-2 md:col-span-1 cursor-pointer overflow-hidden group" onClick={() => handleHeroImageChange(listing.image.url)}>
                  <img src={listing.image.url} className="w-full h-full object-cover transition-transform group-hover:scale-105" alt="Main" />
                </div>
                <div className="col-span-2 md:col-span-1 grid grid-rows-2 gap-4">
                  {listing.gallery.slice(0, 2).map((img: any, i: number) => (
                    <div key={i} className="overflow-hidden group cursor-pointer" onClick={() => handleHeroImageChange(img.url)}>
                      <img src={img.url} className="w-full h-full object-cover transition-transform group-hover:scale-105" alt="Gallery" />
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* Amenities */}
            <section className="bg-white border p-8 md:p-12">
              <h3 className="font-serif text-2xl mb-8">Refined Comforts</h3>
              <div className="grid grid-cols-2 gap-6">
                {listing.amenities.map((amt: string, i: number) => (
                  <div key={i} className="flex items-center gap-4 text-[#6A6A6A]">
                    <Check size={16} className="text-goldAccent" />
                    <span>{amt}</span>
                  </div>
                ))}
              </div>
            </section>

            {!isOwner && (
              <section className="bg-deepNavy text-white p-8 md:p-12 rounded-lg relative overflow-hidden">
                <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6">
                  <div>
                    <span className="text-goldAccent text-xs font-bold uppercase tracking-widest mb-2 block">Your Host</span>
                    <h3 className="font-serif text-3xl">Have questions?</h3>
                    <p className="text-gray-300 mt-2 max-w-md">Connect directly with the host to discuss special requirements or availability.</p>
                  </div>
                  <button
                    onClick={handleChatWithHost}
                    className="bg-goldAccent text-deepNavy px-8 py-3 font-bold uppercase text-xs tracking-widest hover:bg-white transition-colors flex items-center gap-2"
                  >
                    <MessageCircle size={16} /> Chat with Host
                  </button>
                </div>
                {/* Background Pattern */}
                <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
              </section>
            )}

            {/* Map */}
            <section className="space-y-6">
              <h3 className="font-serif text-2xl">The Location</h3>
              <div className="h-112.5 w-full">
                <ListingMap coordinates={listing.geometry.coordinates} title={listing.title} />
              </div>
            </section>

            {/* --- REVIEWS SECTION --- */}
            <section className="border-t border-gray-100 pt-16">
              <div className="flex flex-col md:flex-row justify-between items-end gap-4 mb-8">
                <div>
                  <h3 className="font-serif text-3xl flex items-center gap-3">
                    Guest Impressions
                  </h3>
                  <div className="flex items-center gap-2 mt-2 text-deepNavy">
                    <Star size={20} className="fill-deepNavy" />
                    <span className="text-xl font-bold">{listing.averageRating ? listing.averageRating.toFixed(2) : "New"}</span>
                    <span className="text-mutedGrey">•</span>
                    <span className="text-lg underline decoration-goldAccent underline-offset-4">{listing.totalReviews || listing.reviews.length} reviews</span>
                  </div>
                </div>

                {/* WRITE REVIEW BUTTON */}
                {user && !isOwner && (
                  <button
                    onClick={() => setIsReviewModalOpen(true)}
                    className="flex items-center gap-2 bg-white border border-deepNavy text-deepNavy px-6 py-2 hover:bg-deepNavy hover:text-white transition-all text-sm font-bold uppercase tracking-wider"
                  >
                    <Plus size={16} /> Write a Review
                  </button>
                )}
              </div>

              {listing.reviews.length === 0 ? (
                <div className="p-8 bg-gray-50 text-center rounded-lg border border-dashed border-gray-200">
                  <p className="text-mutedGrey italic mb-4">No reviews yet. Be the first to experience this sanctuary.</p>
                  {user && !isOwner && (
                    <button onClick={() => setIsReviewModalOpen(true)} className="text-goldAccent font-bold hover:underline">Share your experience</button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                  {listing.reviews.map((review: any) => (
                    <div key={review._id} className="space-y-4">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-full bg-deepNavy text-goldAccent flex items-center justify-center font-bold">
                          {review.author?.username?.charAt(0).toUpperCase() || "A"}
                        </div>
                        <div>
                          <h4 className="font-bold text-sm text-deepNavy">{review.author?.username || "Anonymous"}</h4>
                          <div className="flex text-goldAccent text-[10px] mt-1">
                            {renderStars(review.rating)}
                          </div>
                        </div>
                        {user && review.author && user._id === review.author._id && (
                          <button
                            onClick={() => handleDeleteReview(review._id)}
                            disabled={deletingReviewId === review._id}
                            className="text-gray-400 hover:text-red-500 transition-colors p-2 rounded-full hover:bg-red-50"
                          >
                            {deletingReviewId === review._id ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
                          </button>
                        )}
                      </div>
                      <p className="text-mutedGrey text-sm leading-relaxed">"{review.comment}"</p>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Recommendations */}
            <section className="pt-16 border-t">
              <h3 className="font-serif text-3xl mb-8">Similar Sanctuaries</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {recommendations?.map((rec: any) => (
                  <a href={`/listings/${rec.id}`} key={rec.id} className="group similar-card">
                    <div className="relative h-64 overflow-hidden bg-gray-200 mb-4">
                      <img src={rec.image} className="w-full h-full object-cover transition-transform group-hover:scale-110" alt={rec.title} />
                      <div className="similar-overlay absolute inset-0 bg-deepNavy/20 opacity-0 flex items-center justify-center transition-opacity">
                        <span className="bg-white px-4 py-2 text-xs font-bold uppercase tracking-widest text-deepNavy">View Sanctuary</span>
                      </div>
                    </div>
                    <h4 className="font-serif text-xl group-hover:text-goldAccent">{rec.title.replace('Title: ', '')}</h4>
                    <div className="text-[10px] uppercase font-bold text-goldAccent mt-1">{Math.round(rec.match_score * 100)}% Match</div>
                  </a>
                ))}
              </div>
            </section>
          </div>

          {/* Booking Sidebar */}
          <div className="lg:col-span-4 relative">
            <div className="sticky top-24">
              <DateRangePicker
                startDate={selectedStart}
                endDate={selectedEnd}
                onDatesChange={(start, end) => {
                  setSelectedStart(start);
                  setSelectedEnd(end);
                }}
                blockedDates={bookedDates}
                showGuests={true}
                maxGuests={listing.maxGuests}
                guests={guests}
                onGuestsChange={setGuests}
                pricePerNight={listing.price}
                showPricing={true}
                onReserve={handleInitiateBooking}
                loading={bookingLoading}
                isOwner={isOwner}
                onEdit={() => router.push(`/listings/${id}/edit`)}
                onDelete={handleDeleteListing}
                deleting={isDeleting}
              />
            </div>
          </div>
        </main>

        {/* Success Modal */}
        {isModalOpen && (
          <div className="fixed inset-0 z-100 flex items-center justify-center modal-overlay">
            <div className="bg-white p-12 max-w-md w-full mx-4 shadow-2xl relative text-center">
              <div className="w-16 h-16 bg-goldAccent rounded-full flex items-center justify-center mx-auto mb-6"><i className="fa-solid fa-check text-2xl"></i></div>
              <h3 className="font-serif text-3xl mb-2">Request Sent</h3>
              <p className="text-[#6A6A6A] mb-6">Dates held for {listing.title}.</p>
              <button onClick={() => setIsModalOpen(false)} className="bg-deepNavy text-white px-8 py-3 w-full font-bold uppercase text-xs tracking-widest">Close</button>
            </div>
          </div>
        )}

        {/* --- REVIEW MODAL --- */}
        {isReviewModalOpen && (
          <div className="fixed inset-0 modal-z-index flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
            <div className="bg-white w-full max-w-lg shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-300">
              <div className="bg-deepNavy p-6 flex justify-between items-center text-white">
                <h3 className="font-serif text-xl">Share Your Experience</h3>
                <button onClick={() => setIsReviewModalOpen(false)} className="hover:text-goldAccent transition-colors"><X /></button>
              </div>

              <div className="p-8 space-y-6">
                {/* Star Selection */}
                <div className="flex flex-col items-center gap-2">
                  <label className="text-xs uppercase tracking-widest text-[#6A6A6A] font-bold">Your Rating</label>
                  <div className="flex gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setNewReviewRating(star)}
                        className="transition-transform hover:scale-110 focus:outline-none"
                      >
                        <Star
                          size={32}
                          className={`${star <= newReviewRating ? "fill-goldAccent text-goldAccent" : "text-gray-300"}`}
                        />
                      </button>
                    ))}
                  </div>
                  <span className="text-deepNavy font-bold">{newReviewRating} / 5</span>
                </div>

                {/* Comment Input */}
                <div className="space-y-2">
                  <label className="text-xs uppercase tracking-widest text-[#6A6A6A] font-bold">Your Message</label>
                  <textarea
                    value={newReviewComment}
                    onChange={(e) => setNewReviewComment(e.target.value)}
                    placeholder="What made your stay special?"
                    className="w-full h-32 p-4 border border-gray-200 focus:border-deepNavy focus:ring-1 focus:ring-deepNavy outline-none resize-none text-deepNavy bg-gray-50"
                  />
                </div>

                {/* Actions */}
                <div className="flex gap-4 pt-2">
                  <button
                    onClick={() => setIsReviewModalOpen(false)}
                    className="flex-1 py-3 border border-gray-300 text-gray-500 font-bold uppercase text-xs tracking-widest hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSubmitReview}
                    disabled={reviewSubmitting || !newReviewComment.trim()}
                    className="flex-1 py-3 bg-deepNavy text-white font-bold uppercase text-xs tracking-widest hover:bg-goldAccent hover:text-deepNavy transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {reviewSubmitting ? <Loader2 className="animate-spin" size={16} /> : "Submit Review"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
      <ChatWidget />
      <Footer />
    </>
  );
}