'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import api from '@/lib/axios';
import { ArrowRight, SlidersHorizontal, Loader2 } from 'lucide-react';
import { Listing } from '@/types';
import Footer from '@/components/footer/Footer';
import ChatWidget from '@/components/ChatWidget';

// --- Configuration ---
const CATEGORIES = [
    "Architectural Gems", "Private Islands", "Urban Lofts", "Forest Retreats",
    "Historic Castles", "Alpine Chalets", "Desert Oases", "Vineyard Estates",
    "Cliffside Havens", "Modern Glasshouses"
];

const CATEGORY_METADATA: Record<string, { img: string; desc: string }> = {
    "Architectural Gems": {
        img: "https://images.unsplash.com/photo-1511818966892-d7d671e672a2?ixlib=rb-4.0.3&auto=format&fit=crop&w=2000&q=80",
        desc: "Homes that defy convention. Immerse yourself in spaces where design meets destiny."
    },
    "Private Islands": {
        img: "https://images.unsplash.com/photo-1596394516093-501ba68a0ba6?ixlib=rb-4.0.3&auto=format&fit=crop&w=2000&q=80",
        desc: "Complete seclusion surrounded by azure waters. Your own kingdom for a week."
    },
    "Urban Lofts": {
        img: "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?ixlib=rb-4.0.3&auto=format&fit=crop&w=2000&q=80",
        desc: "High ceilings, exposed brick, and the city lights as your backdrop."
    },
    "Forest Retreats": {
        img: "https://images.unsplash.com/photo-1628183124286-f592313efe18?q=80&w=1332&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
        desc: "Reconnect with nature in secluded cabins and canopy hideaways."
    },
    "Historic Castles": {
        img: "https://images.unsplash.com/photo-1533154683836-84ea7a0bc310?ixlib=rb-4.0.3&auto=format&fit=crop&w=2000&q=80",
        desc: "Live like royalty in centuries-old fortresses and chateaus."
    },
    "Alpine Chalets": {
        img: "https://images.unsplash.com/photo-1519817914152-22d216bb9170?ixlib=rb-4.0.3&auto=format&fit=crop&w=2000&q=80",
        desc: "Snow-capped peaks, roaring fires, and après-ski luxury."
    },
    "Desert Oases": {
        img: "https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?ixlib=rb-4.0.3&auto=format&fit=crop&w=2000&q=80",
        desc: "Stark beauty, starry nights, and silence."
    },
    "Vineyard Estates": {
        img: "https://images.unsplash.com/photo-1721095883044-9d30ec10be3e?q=80&w=687&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
        desc: "Rolling hills, fine wines, and rustic elegance."
    },
    "Cliffside Havens": {
        img: "https://images.unsplash.com/photo-1566073771259-6a8506099945?ixlib=rb-4.0.3&auto=format&fit=crop&w=2000&q=80",
        desc: "Life on the edge, with endless ocean horizons."
    },
    "Modern Glasshouses": {
        img: "https://images.unsplash.com/photo-1481277542470-605612bd2d61?ixlib=rb-4.0.3&auto=format&fit=crop&w=2000&q=80",
        desc: "Transparency and light. Living without walls."
    }
};

export default function CategoriesContent() {
    const searchParams = useSearchParams();
    const router = useRouter();

    const urlCategory = searchParams.get('category');
    const initialCategory = CATEGORIES.includes(urlCategory || "")
        ? urlCategory!
        : CATEGORIES[0];

    // --- State ---
    const [activeCategory, setActiveCategory] = useState(initialCategory);
    const [listings, setListings] = useState<Listing[]>([]);
    const [loading, setLoading] = useState(true);
    const [heroLoaded, setHeroLoaded] = useState(false);

    // Pagination State
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);

    // Sync activeCategory with URL
    useEffect(() => {
        const categoryFromUrl = searchParams.get('category');
        if (categoryFromUrl && CATEGORIES.includes(categoryFromUrl)) {
            setActiveCategory(categoryFromUrl);
            setPage(1);
        } else if (!categoryFromUrl) {
            router.replace(`/categories?category=${encodeURIComponent(CATEGORIES[0])}`, { scroll: false });
        }
    }, [searchParams, router]);

    // Fetch listings
    const fetchListings = async (category: string, pageNum: number, isLoadMore: boolean = false) => {
        try {
            if (isLoadMore) setLoadingMore(true);
            else setLoading(true);

            const { data } = await api.get('/listings', {
                params: {
                    category,
                    page: pageNum,
                    limit: 12
                }
            });

            const newItems = data.listings || [];

            if (isLoadMore) {
                setListings(prev => [...prev, ...newItems]);
            } else {
                setListings(newItems);
            }

            setHasMore(data.meta.hasMore);
        } catch (err) {
            console.error("Failed to fetch listings", err);
        } finally {
            setLoading(false);
            setLoadingMore(false);
        }
    };

    useEffect(() => {
        setHeroLoaded(false);
        fetchListings(activeCategory, 1, false);
    }, [activeCategory]);

    const handleLoadMore = () => {
        const nextPage = page + 1;
        setPage(nextPage);
        fetchListings(activeCategory, nextPage, true);
    };

    const currentMeta = CATEGORY_METADATA[activeCategory] || CATEGORY_METADATA[CATEGORIES[0]];

    return (
        <div className="bg-[#FAFAFA] font-sans text-deepNavy selection:bg-goldAccent selection:text-white min-h-screen">
            {/* Hero */}
            <header className="relative h-[60vh] w-full overflow-hidden flex items-center justify-center">
                <div className="absolute inset-0 bg-deepNavy">
                    <img
                        src={currentMeta.img}
                        className={`w-full h-full object-cover transition-opacity duration-700 ease-in-out ${heroLoaded ? 'opacity-60' : 'opacity-0'}`}
                        alt={activeCategory}
                        onLoad={() => setHeroLoaded(true)}
                    />
                    <div className="absolute inset-0 bg-linear-to-t from-deepNavy via-deepNavy/20 to-transparent"></div>
                </div>

                <div className="relative z-10 text-center px-4 max-w-4xl mx-auto animate-fade-in-up">
                    <span className="text-goldAccent font-bold uppercase tracking-[0.2em] text-xs mb-4 block">The Collection</span>
                    <h1 className="font-serif text-5xl md:text-7xl text-white mb-6 text-shadow-lg">{activeCategory}</h1>
                    <p className="text-gray-200 text-lg font-light max-w-2xl mx-auto">
                        {currentMeta.desc}
                    </p>
                </div>
            </header>

            {/* Sticky Tabs */}
            <div className="sticky top-0 z-40 bg-white border-b border-gray-200 shadow-sm">
                <div className="container mx-auto px-6 lg:px-12">
                    <div className="flex items-center gap-8 overflow-x-auto no-scrollbar py-4">
                        {CATEGORIES.map((cat) => (
                            <button
                                key={cat}
                                onClick={() => {
                                    setActiveCategory(cat);
                                    setPage(1);
                                    setListings([]);
                                    router.push(`/categories?category=${encodeURIComponent(cat)}`, { scroll: false });
                                }}
                                className={`px-4 py-2 text-sm font-semibold whitespace-nowrap border-b-2 transition-all ${activeCategory === cat
                                    ? 'text-deepNavy border-goldAccent'
                                    : 'text-mutedGrey border-transparent hover:text-deepNavy'
                                    }`}
                            >
                                {cat}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* Listings Grid */}
            <main className="container mx-auto px-6 lg:px-12 py-16 min-h-screen">
                <div className="flex justify-between items-end mb-8">
                    <span className="text-mutedGrey text-sm font-medium">
                        {loading ? 'Searching...' : `Showing ${listings.length} properties`}
                    </span>

                    <button className="border border-gray-300 px-4 py-2 text-xs font-bold uppercase tracking-widest hover:bg-deepNavy hover:text-white transition-colors flex items-center gap-2">
                        Filters <SlidersHorizontal size={14} />
                    </button>
                </div>

                {loading && listings.length === 0 ? (
                    <div className="flex justify-center items-center h-64">
                        <Loader2 className="w-8 h-8 animate-spin text-goldAccent" />
                    </div>
                ) : listings.length === 0 ? (
                    <div className="text-center py-20">
                        <p className="font-serif text-xl text-deepNavy">No sanctuaries found in this collection.</p>
                        <p className="text-mutedGrey text-sm mt-2">Try selecting a different category.</p>
                    </div>
                ) : (
                    <>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12">
                            {listings.map((item) => (
                                <Link href={`/listings/${item._id}`} key={item._id} className="group cursor-pointer flex flex-col gap-4">
                                    <div className="relative aspect-4/3 overflow-hidden bg-gray-200">
                                        <img
                                            src={item.image.url}
                                            alt={item.title}
                                            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                                        />
                                        <div className="absolute inset-0 bg-deepNavy/10 group-hover:bg-transparent transition-colors"></div>
                                        <div className="absolute top-4 right-4 bg-white/90 backdrop-blur-sm p-2 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300 transform translate-y-2 group-hover:translate-y-0 shadow-lg">
                                            <ArrowRight size={16} className="-rotate-45 text-deepNavy" />
                                        </div>
                                    </div>

                                    <div>
                                        <div className="flex justify-between items-start mb-1">
                                            <h3 className="font-serif text-xl text-deepNavy group-hover:text-goldAccent transition-colors truncate pr-4">
                                                {item.title}
                                            </h3>
                                            <span className="font-bold text-deepNavy whitespace-nowrap">₹{item.price.toLocaleString()}</span>
                                        </div>
                                        <p className="text-xs text-mutedGrey uppercase tracking-widest truncate">{item.location}</p>
                                    </div>
                                </Link>
                            ))}
                        </div>

                        {hasMore && (
                            <div className="text-center mt-20">
                                <button
                                    onClick={() => {
                                        const nextPage = page + 1;
                                        setPage(nextPage);
                                        fetchListings(activeCategory, nextPage, true);
                                    }}
                                    disabled={loadingMore}
                                    className="border-b border-deepNavy pb-1 text-deepNavy text-xs font-bold uppercase tracking-widest hover:text-goldAccent hover:border-goldAccent transition-all disabled:opacity-50"
                                >
                                    {loadingMore ? 'Loading...' : 'Load More Residences'}
                                </button>
                            </div>
                        )}
                    </>
                )}
            </main>

            <ChatWidget />
            <Footer />
        </div>
    );
}