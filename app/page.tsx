"use client";
import { useEffect, useState, useRef } from "react";
import axios from "axios";
import {
  MapPin, Calendar, User, ArrowRight, ArrowLeft,
  Instagram, Twitter, Paperclip, Star,
  Sparkles
} from "lucide-react";
import ChatWidget from "@/components/ChatWidget";
import { Listing } from "@/types";
import { useAuth } from "@/context/AuthContext";
import api from "@/lib/axios";
import Link from "next/link";
import { useRouter } from "next/navigation";
import DateRangePicker from "@/components/DateRangePicker";
import Footer from "@/components/footer/Footer";

interface AIRecommendation {
  id: string;
  title: string;
  image: string; // Note: AI returns a string, not { url: string }
  match_score: string;
}

interface Suggestion {
  place_name: string;
}

const collectionsData = [
  { title: "Architectural Gems", image: "https://images.unsplash.com/photo-1511818966892-d7d671e672a2?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80" },
  { title: "Private Islands", image: "https://images.unsplash.com/photo-1596394516093-501ba68a0ba6?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80" },
  { title: "Urban Lofts", image: "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80" },
  { title: "Forest Retreats", image: "https://images.unsplash.com/photo-1449156493391-d2cfa28e468b?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80" },
  { title: "Historic Castles", image: "https://images.unsplash.com/photo-1533154683836-84ea7a0bc310?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80" },
  { title: "Alpine Chalets", image: "https://images.unsplash.com/photo-1519817914152-22d216bb9170?ixlib=rb-4.0.3&auto=format&fit=crop&w=2000&q=80" },
  { title: "Desert Oases", image: "https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?ixlib=rb-4.0.3&auto=format&fit=crop&w=2000&q=80" },
  { title: "Vineyard Estates", image: "https://images.unsplash.com/photo-1528699297378-0063683f21a8?ixlib=rb-4.0.3&auto=format&fit=crop&w=2000&q=80" },
  { title: "Cliffside Havens", image: "https://images.unsplash.com/photo-1566073771259-6a8506099945?ixlib=rb-4.0.3&auto=format&fit=crop&w=2000&q=80" },
  { title: "Modern Glasshouses", image: "https://images.unsplash.com/photo-1481277542470-605612bd2d61?ixlib=rb-4.0.3&auto=format&fit=crop&w=2000&q=80" }
];

export default function Home() {
  const { user } = useAuth();
  const router = useRouter();

  const [listings, setListings] = useState<Listing[]>([]); // "Trending"
  const [recommended, setRecommended] = useState<AIRecommendation[]>([]);
  const [collectionCounts, setCollectionCounts] = useState<Record<string, number>>({}); // Category Counts
  const [loading, setLoading] = useState(true);

  const [location, setLocation] = useState("");
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [endDate, setEndDate] = useState<Date | null>(null);
  const [guests, setGuests] = useState(2);

  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isLocationFocused, setIsLocationFocused] = useState(false);

  const locationInputRef = useRef<HTMLInputElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // --- 1. Fetch AI Recommendations ---
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);

        try {
          const countsRes = await api.get('/listings/collections');
          setCollectionCounts(countsRes.data);
        } catch (e) { console.error("Collections API missing", e); }

        const listingsRes = await api.get('/listings');
        setListings(listingsRes.data.listings.slice(0, 6));

        if (user) {
          try {
            const aiRes = await api.get('/users/recommendations'); // Calls Node -> Python
            const recs = aiRes.data.recommendations || aiRes.data || [];
            setRecommended(recs);
          } catch (e) {
            console.log("AI not ready or no history yet");
          }
        }
      } catch (err) {
        console.error("Failed to fetch listings", err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [user]);

  useEffect(() => {
    if (!location || location.length < 2) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    const fetchSuggestions = async () => {
      try {
        const { data } = await api.get('/listings/suggestions', {
          params: { location }
        });
        setSuggestions(data);
        setShowSuggestions(true);
      } catch (err) {
        console.error("Suggestions error:", err);
        setSuggestions([]);
      }
    };

    const timeout = setTimeout(fetchSuggestions, 300);
    return () => clearTimeout(timeout);
  }, [location]);

  // Handle search submission
  const handleSearch = () => {
    if (!location.trim()) {
      locationInputRef.current?.focus();
      return;
    }

    const params = new URLSearchParams();
    params.set('location', location.trim());

    if (startDate) params.set('checkIn', startDate.toISOString());
    if (endDate) params.set('checkOut', endDate.toISOString());
    if (guests > 0) params.set('guests', guests.toString());

    router.push(`/search?${params.toString()}`);
  };

  // Handle suggestion click
  const handleSuggestionClick = (place: string) => {
    setLocation(place);
    setShowSuggestions(false);
    setTimeout(() => locationInputRef.current?.focus(), 0);
  };

  // --- Scroll Logic ---
  const scroll = (offset: number) => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollBy({ left: offset, behavior: 'smooth' });
    }
  };

  const cleanTitle = (t: string) => t.replace(/^Title:\s*/i, '');

  return (
    <main className="bg-white overflow-x-hidden">

      {/* Hero Section */}
      <header className="relative h-[85vh] min-h-150 w-full bg-hero-pattern bg-cover bg-center bg-fixed">
        <div className="absolute inset-0 bg-linear-to-b from-deepNavy/30 to-deepNavy/80"></div>
        <div className="relative z-10 h-full flex flex-col justify-center items-center text-center px-4">
          <span className="text-goldAccent font-serif italic text-xl mb-4 animate-fade-in-up">The world awaits</span>
          <h1 className="font-serif text-5xl md:text-7xl lg:text-8xl text-white font-medium mb-8 leading-tight max-w-4xl shadow-sm">
            Curating the <br /> Unforgettable
          </h1>
          <p className="text-gray-200 text-lg md:text-xl max-w-2xl font-light mb-12">
            Discover a collection of the world&apos;s most extraordinary homes, villas, and boutique hotels.
          </p>
        </div>

        {/* Floating Search Widget */}
        <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 translate-y-1/2 w-[90%] max-w-5xl bg-white shadow-2xl p-6 md:p-8 z-20">
          <div className="flex flex-col md:flex-row gap-4 md:items-end">
            {/* Location */}
            <div className="flex-1 relative">
              <label className="block text-xs font-bold text-mutedGrey uppercase tracking-widest mb-2">Location</label>
              <div className="relative border-b border-gray-200 pb-2">
                <MapPin className="text-goldAccent absolute left-0 top-1 w-4 h-4" />
                <input
                  ref={locationInputRef}
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  onFocus={() => setIsLocationFocused(true)}
                  onBlur={() => {
                    // Longer delay to safely allow suggestion clicks
                    setTimeout(() => {
                      if (isLocationFocused) { // Only hide if we haven't clicked a suggestion
                        setIsLocationFocused(false);
                      }
                    }, 300);
                  }}
                  onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                  placeholder="Where are you going?"
                  className="w-full pl-8 focus:outline-none text-deepNavy font-serif text-lg placeholder-gray-300 bg-transparent"
                />
              </div>

              {/* Suggestions Dropdown */}
              {showSuggestions && isLocationFocused && suggestions.length > 0 && (
                <div className="absolute top-full left-0 right-0 mt-4 bg-white border border-gray-100 rounded-lg shadow-2xl overflow-hidden z-50">
                  <ul>
                    {suggestions.map((s, i) => (
                      <li
                        key={i}
                        onMouseDown={(e) => {
                          e.preventDefault(); // Prevent blur from firing too early
                          setLocation(s.place_name);
                          setShowSuggestions(false);
                          setIsLocationFocused(false); // Force hide dropdown immediately
                          locationInputRef.current?.focus(); // Return focus to input
                        }}
                        className="px-6 py-3 hover:bg-creamWhite cursor-pointer transition-colors flex items-center gap-3"
                      >
                        <MapPin className="w-4 h-4 text-goldAccent" />
                        <span className="font-medium text-deepNavy">{s.place_name}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
            {/* Dates - Using DateRangePicker inline mode */}
            <div className="flex-1">
              <label className="block text-xs font-bold text-mutedGrey uppercase tracking-widest mb-2">Dates</label>
              <div className="relative border-b border-gray-200 pb-2">
                <div>
                  <DateRangePicker
                    mode="inline"
                    startDate={startDate}
                    endDate={endDate}
                    onDatesChange={(start, end) => {
                      setStartDate(start);
                      setEndDate(end);
                    }}
                  />
                </div>
              </div>
            </div>
            {/* Guests */}
            <div className="flex-1">
              <label className="block text-xs font-bold text-mutedGrey uppercase tracking-widest mb-2">Travelers</label>
              <div className="relative border-b border-gray-200 pb-2">
                <User className="text-goldAccent absolute left-0 top-1 w-4 h-4" />
                <select
                  value={guests}
                  onChange={(e) => setGuests(Number(e.target.value))}
                  className="w-full pl-8 pr-8 focus:outline-none text-deepNavy font-serif text-lg bg-transparent appearance-none"
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8].map(n => (
                    <option key={n} value={n}>
                      {n} {n === 1 ? 'Adult' : 'Adults'}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <button
              type="button"
              onClick={handleSearch}
              className="bg-deepNavy text-white px-8 py-4 uppercase text-xs font-bold tracking-widest hover:bg-goldAccent hover:text-deepNavy transition-colors mt-4 md:mt-0"
            >
              Search
            </button>
          </div>
        </div>
      </header>

      {/* Editorial / Philosophy Section */}
      <section className="pt-32 pb-20 bg-creamWhite">
        <div className="container mx-auto px-6 lg:px-12 flex flex-col md:flex-row items-center gap-16">
          <div className="md:w-1/2">
            <div className="relative">
              <div className="absolute -top-4 -left-4 w-24 h-24 border-t-2 border-l-2 border-goldAccent"></div>
              <img src="https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80" alt="Interior" className="w-full h-auto object-cover shadow-xl relative z-10" />
              <div className="absolute -bottom-4 -right-4 w-24 h-24 border-b-2 border-r-2 border-goldAccent z-0"></div>
            </div>
          </div>
          <div className="md:w-1/2">
            <span className="text-goldAccent font-bold tracking-widest text-xs uppercase mb-2 block">Our Philosophy</span>
            <h2 className="font-serif text-4xl md:text-5xl text-deepNavy mb-6">Beyond the Ordinary</h2>
            <p className="text-mutedGrey text-lg leading-relaxed mb-6">
              We believe travel is an art form. It&apos;s not just about a bed to sleep in, but the story you live while you&apos;re there. From secluded cliffside villas in Amalfi to modern glass cabins in Iceland, every property is hand-picked for its character.
            </p>
            <a href="#" className="inline-flex items-center gap-3 text-deepNavy font-bold uppercase text-xs tracking-widest border-b border-deepNavy pb-1 hover:text-goldAccent hover:border-goldAccent transition-all">
              Read Our Story <ArrowRight className="w-4 h-4" />
            </a>
          </div>
        </div>
      </section>

      {/* --- AI RECOMMENDATIONS (Dynamic) --- */}
      {user && recommended.length > 0 && (
        <section className="py-20 bg-deepNavy text-white">
          <div className="container mx-auto px-6 lg:px-12">
            <div className="flex items-end justify-between mb-10">
              <div>
                <span className="text-goldAccent font-bold tracking-widest text-xs uppercase flex items-center gap-2">
                  <Sparkles size={14} /> Curated For You
                </span>
                <h2 className="font-serif text-4xl mt-2">Your Personal Selection</h2>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {recommended.slice(0, 3).map((item) => (
                <Link href={`/listings/${item.id}`} key={item.id} className="group cursor-pointer">
                  {/* Image Container */}
                  <div className="relative h-72 overflow-hidden mb-4 rounded-sm bg-gray-800">
                    <img
                      src={item.image}
                      alt={item.title}
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110 opacity-90 group-hover:opacity-100"
                    />
                    <div className="absolute top-3 right-3 bg-white/10 backdrop-blur-md px-3 py-1 rounded-full border border-white/20">
                      <span className="text-[10px] font-bold text-white uppercase tracking-wider">
                        {Math.round(parseFloat(item.match_score) * 100)}% Match
                      </span>
                    </div>
                  </div>

                  {/* Content */}
                  <div>
                    <h3 className="font-serif text-xl mt-1 mb-2 group-hover:text-goldAccent transition-colors truncate">
                      {cleanTitle(item.title)}
                    </h3>
                    <p className="text-gray-400 text-sm flex items-center gap-1">
                      View Details <ArrowRight size={12} className="text-goldAccent" />
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Curated Collections (Horizontal Scroll) */}
      <section className="py-20 bg-white">
        <div className="container mx-auto px-6 lg:px-12 mb-10 flex justify-between items-end">
          <div>
            <span className="text-goldAccent font-bold tracking-widest text-xs uppercase">Curated Collections</span>
            <h2 className="font-serif text-4xl text-deepNavy mt-2">Find Your Vibe</h2>
          </div>

          <div className="hidden md:flex gap-3">
            <button
              onClick={() => scroll(-350)}
              className="w-12 h-12 border border-deepNavy text-deepNavy flex items-center justify-center hover:bg-deepNavy hover:text-goldAccent transition-all duration-300 active:scale-95"
              aria-label="Scroll Left"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <button
              onClick={() => scroll(350)}
              className="w-12 h-12 border border-deepNavy text-deepNavy flex items-center justify-center hover:bg-deepNavy hover:text-goldAccent transition-all duration-300 active:scale-95"
              aria-label="Scroll Right"
            >
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div
          ref={scrollContainerRef}
          className="flex overflow-x-auto gap-6 px-6 lg:px-12 pb-8 no-scrollbar scroll-smooth"
        >
          {collectionsData.map((item, index) => (
            <Link href={`/categories?category=${encodeURIComponent(item.title)}`} key={index} className="min-w-70 md:min-w-87.5 group cursor-pointer">
              <div className="h-100 overflow-hidden relative mb-4">
                <div className="absolute inset-0 bg-deepNavy/20 group-hover:bg-transparent transition-colors z-10"></div>
                <img src={item.image} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" alt={item.title} />
              </div>
              <div className="flex justify-between items-end border-b border-gray-200 pb-2">
                <div>
                  <h3 className="font-serif text-2xl text-deepNavy group-hover:text-goldAccent transition-colors">{item.title}</h3>
                  <p className="text-mutedGrey text-sm mt-1">{collectionCounts[item.title] || 0} Properties</p>
                </div>
                <div className="w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center text-mutedGrey group-hover:bg-deepNavy group-hover:text-goldAccent group-hover:border-deepNavy transition-all">
                  <ArrowRight className="w-4 h-4 -rotate-45 group-hover:rotate-0 transition-transform" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Destination (Masonry Style) */}
      <section className="py-20 bg-deepNavy text-white">
        <div className="container mx-auto px-6 lg:px-12">
          <div className="text-center mb-16">
            <span className="text-goldAccent font-bold tracking-widest text-xs uppercase">Trending Now</span>
            <h2 className="font-serif text-4xl md:text-5xl mt-3">The Gold Standard</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 auto-rows-[300px]">
            {/* Large Item */}
            <div className="md:col-span-2 md:row-span-2 relative group overflow-hidden cursor-pointer">
              <img src="https://images.unsplash.com/photo-1512918760383-eda27c3b7c95?ixlib=rb-4.0.3&auto=format&fit=crop&w=1200&q=80" className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 opacity-80 group-hover:opacity-100" alt="Morocco" />
              <div className="absolute bottom-0 left-0 p-8 bg-linear-to-t from-deepNavy to-transparent w-full">
                <span className="text-goldAccent text-xs font-bold uppercase tracking-widest mb-1 block">Morocco</span>
                <h3 className="font-serif text-3xl">The Royal Mansour</h3>
                <p className="text-gray-300 text-sm mt-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300 transform translate-y-2 group-hover:translate-y-0">Experience the timeless elegance of Marrakech in a private riad.</p>
              </div>
            </div>

            {/* Tall Item */}
            <div className="md:row-span-2 relative group overflow-hidden cursor-pointer">
              <img src="https://images.unsplash.com/photo-1507643179173-617aa8769db4?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80" className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 opacity-80 group-hover:opacity-100" alt="Santorini" />
              <div className="absolute bottom-0 left-0 p-8 bg-linear-to-t from-deepNavy to-transparent w-full">
                <span className="text-goldAccent text-xs font-bold uppercase tracking-widest mb-1 block">Greece</span>
                <h3 className="font-serif text-2xl">Cliffside Oia</h3>
              </div>
            </div>

            {/* Small Item */}
            <div className="relative group overflow-hidden cursor-pointer">
              <img src="https://images.unsplash.com/photo-1534088568595-a066f410bcda?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80" className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 opacity-80 group-hover:opacity-100" alt="Alps" />
              <div className="absolute bottom-0 left-0 p-6 bg-linear-to-t from-deepNavy to-transparent w-full">
                <span className="text-goldAccent text-xs font-bold uppercase tracking-widest mb-1 block">Swiss Alps</span>
                <h3 className="font-serif text-xl">Winter Chalet</h3>
              </div>
            </div>
            {/* Small Item */}
            <div className="relative group overflow-hidden cursor-pointer">
              <img src="https://images.unsplash.com/photo-1540541338287-41700207dee6?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80" className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 opacity-80 group-hover:opacity-100" alt="Resort" />
              <div className="absolute bottom-0 left-0 p-6 bg-linear-to-t from-deepNavy to-transparent w-full">
                <span className="text-goldAccent text-xs font-bold uppercase tracking-widest mb-1 block">Maldives</span>
                <h3 className="font-serif text-xl">Overwater Villa</h3>
              </div>
            </div>
          </div>

          <div className="text-center mt-12">
            <button className="border border-white text-white px-8 py-3 uppercase text-xs font-bold tracking-widest hover:bg-white hover:text-deepNavy transition-colors">
              View All Destinations
            </button>
          </div>
        </div>
      </section>
      
      <Footer />

      <ChatWidget />
    </main>
  );
}