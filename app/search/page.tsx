'use client';

import React, { useState, useEffect, Suspense } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import api from '@/lib/axios';
import { useDebounce } from '@/hooks/useDebounce';
import {
    Search, MapPin, Star, Heart, Loader2, SlidersHorizontal,
    Compass, Map as MapIcon, Calendar
} from 'lucide-react';
import DatePicker from 'react-datepicker';
import "react-datepicker/dist/react-datepicker.css";
import { useSearchParams } from 'next/navigation';
import DateRangePicker from '@/components/DateRangePicker';
import ChatWidget from '@/components/ChatWidget';

// Dynamic Map
const SearchResultsMap = dynamic(() => import('@/components/SearchResultsMap'), {
    ssr: false,
    loading: () => <div className="h-full w-full bg-gray-100 animate-pulse flex items-center justify-center"><Loader2 className="animate-spin text-mutedGrey" /></div>
});

interface SearchResult {
    _id: string;
    title: string;
    description: string;
    price: number;
    location: string;
    image: { url: string };
    averageRating: number;
    geometry: { coordinates: [number, number] };
}

interface Suggestion {
    place_name: string;
}

const DEFAULT_CENTER: [number, number] = [40.7128, -74.0060];

function SearchContent() {
    const searchParams = useSearchParams();
    const urlLocation = searchParams.get('location');
    const urlCheckIn = searchParams.get('checkIn');
    const urlCheckOut = searchParams.get('checkOut');

    // --- Search State ---
    const [query, setQuery] = useState(urlLocation || "");
    const debouncedQuery = useDebounce(query, 300);
    const [startDate, setStartDate] = useState<Date | null>(null);
    const [endDate, setEndDate] = useState<Date | null>(null);

    // --- Data State ---
    const [results, setResults] = useState<SearchResult[]>([]);
    const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
    const [loading, setLoading] = useState(false);
    const [showSuggestions, setShowSuggestions] = useState(false);

    // --- UI State ---
    const [mapCenter, setMapCenter] = useState<[number, number] | null>(DEFAULT_CENTER);
    const [searchLocation, setSearchLocation] = useState<string>("");
    const [isInputFocused, setIsInputFocused] = useState(false);

    useEffect(() => {
        if (urlCheckIn) {
            const checkInDate = new Date(urlCheckIn);
            if (!isNaN(checkInDate.getTime())) {
                setStartDate(checkInDate);
            }
        }
        if (urlCheckOut) {
            const checkOutDate = new Date(urlCheckOut);
            if (!isNaN(checkOutDate.getTime())) {
                setEndDate(checkOutDate);
            }
        }
    }, [urlCheckIn, urlCheckOut]);

    useEffect(() => {
        if (urlLocation) {
            performSearch(urlLocation);
        }
    }, []);

    // 1. Fetch Suggestions (Autocomplete)
    useEffect(() => {
        if (!debouncedQuery || debouncedQuery.length < 2 || debouncedQuery === searchLocation) {
            setSuggestions([]);
            setShowSuggestions(false);
            return;
        }

        const fetchSuggestions = async () => {
            try {
                const { data } = await api.get(`/listings/suggestions`, {
                    params: { location: debouncedQuery }
                });
                setSuggestions(data);
                setShowSuggestions(true);
            } catch (err) { console.error(err); }
        };
        fetchSuggestions();
    }, [debouncedQuery]);

    // 2. Perform Search (Location + Date Filter)
    const performSearch = async (locationName?: string) => {
        // Use provided location or current query
        const loc = locationName || query;
        if (!loc) return;

        setLoading(true);
        setShowSuggestions(false);
        setQuery(loc);
        setSearchLocation(loc);

        try {
            // Build Query Params
            const params: any = { location: loc };
            if (startDate) params.checkIn = startDate.toISOString();
            if (endDate) params.checkOut = endDate.toISOString();

            const { data } = await api.get(`/listings/searchListings`, { params });

            const validResults = (data.results || []).filter((item: SearchResult) =>
                item.geometry &&
                item.geometry.coordinates &&
                !isNaN(item.geometry.coordinates[0]) &&
                !isNaN(item.geometry.coordinates[1])
            );

            setResults(validResults);

            if (data.searchCenter &&
                Array.isArray(data.searchCenter.coordinates) &&
                data.searchCenter.coordinates.length === 2
            ) {
                const [lng, lat] = data.searchCenter.coordinates; // GeoJSON is [lng, lat]

                if (!isNaN(lat) && !isNaN(lng)) {
                    setMapCenter([lat, lng]);
                } else {
                    setMapCenter(DEFAULT_CENTER);
                }
            } else if (validResults.length > 0) {
                const firstRes = validResults[0];
                setMapCenter([firstRes.geometry.coordinates[1], firstRes.geometry.coordinates[0]]);
            } else {
                // No results? Stay in NYC
                setMapCenter(DEFAULT_CENTER);
            }
        } catch (err) {
            console.error("Search failed", err);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="h-screen flex flex-col bg-[#FAFAFA] font-sans text-deepNavy pt-24 overflow-hidden">

            {/* --- Enhanced Header (Search Bar) --- */}
            <header className="h-20 bg-white border-b border-gray-200 flex items-center px-6 lg:px-8 z-30 shadow-sm relative flex-shrink-0 gap-4">

                {/* Search Inputs Wrapper */}
                <div className="flex-1 max-w-4xl flex items-center bg-[#FAFAFA] border border-gray-200 rounded-full shadow-sm hover:shadow-md transition-shadow divide-x divide-gray-200 p-1">

                    {/* 1. Location Input */}
                    <div className="flex-1 relative px-4">
                        <div className="flex items-center gap-3">
                            <MapPin className="text-mutedGrey w-4 h-4" />
                            <input
                                type="text"
                                value={query}
                                onChange={(e) => { setQuery(e.target.value); setShowSuggestions(true); }}
                                onFocus={() => setIsInputFocused(true)}
                                onBlur={() => {
                                    setTimeout(() => setIsInputFocused(false), 200);
                                }}
                                onKeyDown={(e) => e.key === 'Enter' && performSearch()}
                                placeholder="Where to?"
                                className="w-full bg-transparent border-none outline-none text-sm text-deepNavy placeholder-gray-400 font-medium py-2"
                            />
                        </div>

                        {/* Suggestions Dropdown */}
                        {showSuggestions && isInputFocused && suggestions.length > 0 && (
                            <div className="absolute top-full left-0 w-full mt-4 bg-white border border-gray-100 rounded-xl shadow-xl overflow-hidden z-50">
                                <ul>
                                    {suggestions.map((s, idx) => (
                                        <li
                                            key={idx}
                                            onClick={() => performSearch(s.place_name)}
                                            className="px-4 py-3 hover:bg-[#FAFAFA] cursor-pointer flex items-center gap-3 border-b border-gray-50 last:border-none transition-colors"
                                        >
                                            <div className="w-8 h-8 bg-creamWhite rounded-full flex items-center justify-center text-deepNavy">
                                                <MapPin size={12} />
                                            </div>
                                            <p className="text-sm font-bold text-deepNavy">{s.place_name}</p>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </div>

                    <div className="min-w-[250px] px-2">
                        <DateRangePicker
                            startDate={startDate}
                            endDate={endDate}
                            onDatesChange={(start, end) => {
                                setStartDate(start);
                                setEndDate(end);
                            }}
                            mode='inline'
                        // No guests, no pricing, just dates
                        />
                    </div>

                    {/* 3. Search Button */}
                    <button
                        onClick={() => performSearch()}
                        className="bg-deepNavy text-white w-10 h-10 rounded-full flex items-center justify-center hover:bg-goldAccent hover:text-deepNavy transition-colors"
                    >
                        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                    </button>
                </div>

                <button className="border border-gray-200 rounded-full px-4 py-2 text-xs font-bold uppercase tracking-widest hover:border-deepNavy transition-all flex items-center gap-2 whitespace-nowrap ml-auto">
                    <SlidersHorizontal size={14} /> Filters
                </button>
            </header>

            {/* --- Main Content (Split View) --- */}
            <main className="flex-1 flex overflow-hidden">

                {/* Left: Results List */}
                <div className="w-full lg:w-7/12 xl:w-1/2 overflow-y-auto p-6 lg:p-8 bg-white border-r border-gray-200 scroll-smooth">

                    <div className="mb-6 flex justify-between items-center">
                        <p className="text-xs text-mutedGrey font-bold uppercase tracking-widest">
                            {searchLocation ? (
                                results.length > 0
                                    ? `${results.length} stays found near ${searchLocation}`
                                    : `No available stays found within 10km`
                            ) : (
                                "Ready to explore?"
                            )}
                        </p>
                        {(startDate || endDate) && (
                            <span className="text-xs bg-goldAccent/10 text-deepNavy px-2 py-1 rounded font-bold">
                                {startDate?.toLocaleDateString()} - {endDate?.toLocaleDateString()}
                            </span>
                        )}
                    </div>

                    {results.length === 0 && !loading && (
                        <div className="flex flex-col items-center justify-center h-96 text-center opacity-50">
                            <Compass size={48} className="mb-4 text-goldAccent" />
                            <p className="font-serif text-lg">
                                {searchLocation ? "Try adjusting your dates or location." : "Enter a location to find nearby sanctuaries."}
                            </p>
                        </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        {results.map((item) => (
                            <Link href={`/listings/${item._id}`} key={item._id} className="group cursor-pointer block">
                                <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-gray-100 mb-4">
                                    <img
                                        src={item.image.url}
                                        alt={item.title}
                                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                                    />
                                    <div className="absolute top-3 right-3">
                                        <button className="w-8 h-8 rounded-full bg-white/90 flex items-center justify-center hover:bg-deepNavy hover:text-white transition-all shadow-sm">
                                            <Heart size={14} />
                                        </button>
                                    </div>
                                </div>

                                <div>
                                    <div className="flex justify-between items-start mb-1">
                                        <h3 className="font-serif text-lg text-deepNavy leading-tight group-hover:text-goldAccent transition-colors truncate">{item.title}</h3>
                                        <div className="flex items-center gap-1 text-sm font-bold flex-shrink-0">
                                            <Star size={12} className="text-goldAccent fill-goldAccent" /> {item.averageRating}
                                        </div>
                                    </div>
                                    <p className="text-xs text-mutedGrey uppercase tracking-widest mb-2 flex items-center gap-1 truncate">
                                        <MapPin size={10} /> {item.location}
                                    </p>

                                    <div className="flex items-baseline gap-1 mt-3">
                                        <span className="text-lg font-bold text-deepNavy">₹{item.price.toLocaleString()}</span>
                                        <span className="text-sm text-mutedGrey">/ night</span>
                                    </div>
                                </div>
                            </Link>
                        ))}
                    </div>
                </div>

                {/* Right: Map */}
                <div className="hidden lg:block lg:w-5/12 xl:w-1/2 relative bg-gray-100">
                    <div className="sticky top-40 h-full w-full">
                        <SearchResultsMap results={results} center={mapCenter} />
                    </div>
                </div>
                <ChatWidget />
            </main>
        </div>
    )
}

export default function SearchPage() {
    return (
        <Suspense fallback={<div>Loading Search..</div>}>
            <SearchContent />
        </Suspense>
    )
}