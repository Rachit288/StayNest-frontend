'use client'

import React, { useState, useEffect, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import api from '@/lib/axios';
import { useAuth } from '@/context/AuthContext';
import { Listing } from '@/types';
import {
  MapPin, Star, Heart, Share2, X, Check, Loader2, Info,
  MoveRight,
  MoveLeft
} from 'lucide-react';
import DatePicker from 'react-datepicker';
import "react-datepicker/dist/react-datepicker.css";
import toast from 'react-hot-toast';
import Link from 'next/link';
import dynamic from 'next/dynamic';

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

  // --- Backend Data States ---
  const [data, setData] = useState<{ listing: Listing; recommendations: any[] } | null>(null);
  const [loading, setLoading] = useState(true);

  // --- UI & Interaction States ---
  const [isFading, setIsFading] = useState(false);
  const [heroImage, setHeroImage] = useState("");
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedStart, setSelectedStart] = useState<Date | null>(null);
  const [selectedEnd, setSelectedEnd] = useState<Date | null>(null);
  const [guests, setGuests] = useState("2");
  const [pricing, setPricing] = useState({ nights: 0, subtotal: 0, fee: 0, total: 0 });
  const [errorMsg, setErrorMsg] = useState("");
  const [showSuccess, setShowSuccess] = useState(false);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [bookedDates, setBookedDates] = useState<Date[]>([]); // Dates to disable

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

        const bookingRes = await api.get(`/bookings/${id}`);
        const ranges: DateRange[] = bookingRes.data;

        // Convert ranges to a flat array of disabled dates
        const disabledDates: Date[] = [];
        ranges.forEach((range) => {
          let current = new Date(range.startDate);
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
  }, [id, user]);

  useEffect(() => {
    if (selectedStart && selectedEnd && data?.listing) {
      const nights = Math.ceil(Math.abs(selectedEnd.getTime() - selectedStart.getTime()) / (1000 * 60 * 60 * 24));
      const subtotal = nights * data.listing.price;
      const fee = Math.round(subtotal * SERVICE_FEE_PERCENT);
      setPricing({ nights, subtotal, fee, total: subtotal + fee });
      setErrorMsg("");
    }
  }, [selectedStart, selectedEnd, data]);

  const handleToggleWatchlist = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!user) {
      toast.error("Please sign in to save your favorites.", {
        icon: <Info className="text-goldAccent" />,
        duration: 3000
      });
      return router.push('/login');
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
      return router.push('/login');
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

  const changeMonth = (offset: number) => {
    const today = new Date();
    today.setDate(1);

    const newDate = new Date(currentDate);
    newDate.setMonth(newDate.getMonth() + offset);

    if (
      newDate.getFullYear() < today.getFullYear() ||
      (newDate.getFullYear() === today.getFullYear() &&
        newDate.getMonth() < today.getMonth())
    ) {
      return;
    }

    setCurrentDate(newDate);
  };

  const handleDateClick = (date: Date) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (date < today) return;

    if (!selectedStart || (selectedStart && selectedEnd)) {
      setSelectedStart(date);
      setSelectedEnd(null);
    } else {
      if (date < selectedStart) {
        setSelectedStart(date);
      } else {
        setSelectedEnd(date);
        setIsCalendarOpen(false);
      }
    }
  };

  const isSameDay = (d1: Date, d2: Date) => {
    return (
      d1.getFullYear() === d2.getFullYear() &&
      d1.getMonth() === d2.getMonth() &&
      d1.getDate() === d2.getDate()
    );
  }

  const isBooked = (date: Date) => bookedDates.some(d => isSameDay(d, date));

  // --- 4. Render Calendar Grid ---
  const renderCalendarDays = () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const startDayIndex = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const days = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let i = 0; i < startDayIndex; i++) days.push(<div key={`pad-${i}`}></div>);

    for (let i = 1; i <= daysInMonth; i++) {
      const date = new Date(year, month, i);
      const isPast = date < today;
      const booked = isBooked(date);
      let classes = "aspect-square flex items-center justify-center cursor-pointer rounded-full text-sm transition-all ";

      if (isPast || booked) classes += "text-gray-300 cursor-not-allowed";
      else {
        classes += "hover:bg-[#F4ECD8] hover:text-deepNavy ";
        const isStart = selectedStart && date.getTime() === selectedStart.getTime();
        const isEnd = selectedEnd && date.getTime() === selectedEnd.getTime();
        const isRange = selectedStart && selectedEnd && date > selectedStart && date < selectedEnd;
        if (isStart || isEnd) {
          classes += "bg-deepNavy text-goldAccent font-bold ";
          if (isStart) classes += "rounded-r-none ";
          if (isEnd) classes += "rounded-l-none ";
        } else if (isRange) {
          classes += "bg-[#F4ECD8] text-deepNavy rounded-none ";
        }
      }

      days.push(<div key={i} className={classes} onClick={() => {
        if (isPast || booked) return;
        handleDateClick(date);
      }}>{i}</div>);
    }
    return days;
  };

  if (loading) return <div className="h-screen flex items-center justify-center font-serif text-2xl italic">Loading Sanctuary...</div>;

  const { listing, recommendations } = data;
  const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  return (
    <div className="bg-[#FAFAFA] font-sans text-deepNavy selection:bg-goldAccent selection:text-white min-h-screen">      <style>{`
        .fade-in-up { animation: fadeInUp 0.8s ease-out forwards; }
        @keyframes fadeInUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
        #hero-img { transition: opacity 0.5s ease-in-out; }
        .modal-overlay { background-color: rgba(10, 26, 47, 0.8); }
        .similar-card:hover .similar-overlay { opacity: 1; }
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
              <p className="text-gray-200 text-lg font-light flex items-center gap-2 uppercase tracking-widest">
                <MapPin size={14} className="text-goldAccent" /> {listing.location}, {listing.country}
              </p>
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
            <div className="grid grid-cols-2 gap-4 h-150">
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

          {/* Map */}
          <section className="space-y-6">
            <h3 className="font-serif text-2xl">The Location</h3>
            <div className="h-112.5 w-full">
              <ListingMap coordinates={listing.geometry.coordinates} title={listing.title} />
            </div>
          </section>

          {/* --- REVIEWS SECTION --- */}
          <section className="border-t border-gray-100 pt-16">
            <h3 className="font-serif text-2xl mb-8 flex items-center gap-3">
              Guest Impressions
              <span className="text-sm font-sans font-normal text-mutedGrey bg-gray-100 px-3 py-1 rounded-full">{listing.reviews.length} reviews</span>
            </h3>

            {listing.reviews.length === 0 ? (
              <p className="text-mutedGrey italic">No reviews yet. Be the first to experience this sanctuary.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                {listing.reviews.map((review: any) => (
                  <div key={review._id} className="space-y-4">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-full bg-deepNavy text-goldAccent flex items-center justify-center font-bold">
                        {review.author.username.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <h4 className="font-bold text-sm text-deepNavy">{review.author.username}</h4>
                        <div className="flex text-goldAccent text-[10px]">
                          {[...Array(review.rating)].map((_, i) => <Star key={i} size={10} fill="currentColor" />)}
                        </div>
                      </div>
                    </div>
                    <p className="text-mutedGrey text-sm leading-relaxed">
                      "{review.comment}"
                    </p>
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
          <div className="sticky top-24 bg-white p-8 shadow-xl border-t-4 border-goldAccent">
            <div className="mb-8">
              <span className="text-4xl font-serif">₹{listing.price.toLocaleString('en-IN')}</span>
              <span className="text-xs uppercase tracking-widest text-mutedGrey ml-2">/ night</span>
            </div>

            <div className="mb-6">
              <div className="flex border border-gray-200 cursor-pointer" onClick={() => setIsCalendarOpen(!isCalendarOpen)}>
                <div className="w-1/2 p-3 border-r">
                  <label className="block text-[10px] font-bold uppercase text-deepNavy">Check-in</label>
                  <div className="text-sm font-serif text-[#6A6A6A]">{selectedStart ? selectedStart.toLocaleDateString() : 'Select Date'}</div>
                </div>
                <div className="w-1/2 p-3">
                  <label className="block text-[10px] font-bold uppercase text-deepNavy">Check-out</label>
                  <div className="text-sm font-serif text-[#6A6A6A]">{selectedEnd ? selectedEnd.toLocaleDateString() : 'Select Date'}</div>
                </div>
              </div>

              {isCalendarOpen && (
                <div className="bg-white border border-gray-200 p-4 rounded-lg mt-2 relative z-50">
                  <div className="flex justify-between items-center mb-4">
                    <button onClick={() => changeMonth(-1)} disabled={
                      currentDate.getFullYear() === new Date().getFullYear() && currentDate.getMonth() === new Date().getMonth()
                    } className={`
          p-2 rounded-full transition-all duration-200
          ${currentDate.getFullYear() === new Date().getFullYear() &&
                        currentDate.getMonth() === new Date().getMonth()
                        ? "text-gray-300 cursor-not-allowed"
                        : "text-deepNavy hover:bg-[#F4ECD8] hover:text-goldAccent hover:scale-105"
                      }
        `}
                      aria-label="Previous month"><MoveLeft size={18} /></button>
                    <span className="font-bold font-serif">{monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}</span>
                    <button onClick={() => changeMonth(1)} className="
          p-2 rounded-full text-deepNavy
          transition-all duration-200
          hover:bg-[#F4ECD8]
          hover:text-goldAccent
          hover:scale-105
        "
                      aria-label="Next month"><MoveRight size={18} /></button>
                  </div>
                  <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-[#6A6A6A] mb-2 uppercase">
                    <div>Su</div><div>Mo</div><div>Tu</div><div>We</div><div>Th</div><div>Fr</div><div>Sa</div>
                  </div>
                  <div className="grid grid-cols-7 gap-1">{renderCalendarDays()}</div>
                </div>
              )}
              <div className="border border-gray-200 p-3 mt-4">
                <label className="block text-[10px] uppercase font-bold text-deepNavy tracking-widest mb-1">Guests</label>
                <select
                  value={guests}
                  onChange={(e) => setGuests(e.target.value)}
                  className="w-full bg-transparent border-none outline-none font-serif text-sm"
                >
                  {Array.from({ length: listing.maxGuests }, (_, i) => {
                    const count = i + 1;
                    return (
                      <option key={count} value={count}>
                        {count} {count === 1 ? "Adult" : "Adults"}
                      </option>
                    );
                  })}
                </select>
              </div>
            </div>

            <button
              onClick={handleInitiateBooking}
              className="w-full bg-deepNavy text-white py-5 font-bold uppercase text-[10px] tracking-[0.2em] hover:bg-goldAccent hover:text-deepNavy transition-all duration-300 shadow-xl"
            >
              Reserve Now
            </button>

            {pricing.nights > 0 && (
              <div className="mt-8 pt-6 border-t space-y-3">
                <div className="flex justify-between text-sm text-[#6A6A6A]">
                  <span>₹{listing.price} x {pricing.nights} nights</span>
                  <span>₹{pricing.subtotal.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm text-mutedGrey">
                  <span>Service Fee</span>
                  <span id="serviceFee">₹{pricing.fee}</span>
                </div>
                <div className="flex justify-between text-base font-bold text-deepNavy pt-4 border-t">
                  <span>Total</span>
                  <span>₹{pricing.total.toLocaleString()}</span>
                </div>
              </div>
            )}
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
    </div>
  );
}