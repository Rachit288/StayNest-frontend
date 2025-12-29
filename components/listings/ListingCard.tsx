'use client';

import Link from "next/link";
import { Heart, Star, MapPin } from "lucide-react";
import { Listing } from "@/types"; // Import your real type
import { useAuth } from "@/context/AuthContext";
import { useState, useEffect } from "react";
import api from "@/lib/axios";
import toast from "react-hot-toast";

interface ListingCardProps {
  data: Listing;
}

const ListingCard: React.FC<ListingCardProps> = ({ data }) => {
  const { user } = useAuth();
  const [isFavorite, setIsFavorite] = useState(false);

  // Sync favorite state when user loads or changes
  useEffect(() => {
    if (user && (user as any).watchlist?.includes(data._id)) {
      setIsFavorite(true);
    } else {
      setIsFavorite(false);
    }
  }, [user, data._id]);

  const toggleFavorite = async (e: React.MouseEvent) => {
    e.preventDefault(); // Prevent navigating to details page
    e.stopPropagation();

    if (!user) {
      return toast.error("Please login to save listings");
    }

    // Optimistic UI update
    setIsFavorite(!isFavorite);

    try {
      const res = await api.post('/users/watchlist', { listingId: data._id });
      // Verify with backend response
      setIsFavorite(res.data.action === 'added');
      toast.success(res.data.message);
    } catch (error) {
      setIsFavorite(!isFavorite); // Revert on error
      toast.error("Failed to update watchlist");
    }
  };

  return (
    <Link href={`/listings/${data._id}`} className="col-span-1 cursor-pointer group">
      {/* CARD CONTAINER */}
      <div className="flex flex-col gap-2 bg-white p-3 rounded-xl shadow-sm hover:shadow-xl transition-all duration-300 border border-gray-100 hover:border-goldAccent/30 h-full">
        
        {/* IMAGE REGION */}
        <div className="aspect-4/3 w-full relative overflow-hidden rounded-lg bg-gray-200">
          <img
            alt={data.title}
            src={data.image.url}
            className="object-cover h-full w-full group-hover:scale-110 transition duration-500"
          />
          
          {/* Favorite Button (Top Right) */}
          <button 
            onClick={toggleFavorite}
            className="absolute top-3 right-3 p-2 rounded-full hover:bg-white/20 transition-all active:scale-95"
          >
             <Heart 
                size={24} 
                className={`transition-colors ${isFavorite ? "fill-red-500 text-red-500" : "fill-black/40 text-white"}`} 
             />
          </button>

          {/* Category Badge (Top Left) */}
          <div className="absolute top-3 left-3 bg-white/90 backdrop-blur-sm px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider text-deepNavy shadow-sm">
            {data.category || "Stay"}
          </div>
        </div>

        {/* INFO REGION */}
        <div className="mt-2 flex flex-col px-1 pb-1 flex-1">
          
          {/* Top Row: Title & Rating */}
          <div className="flex justify-between items-start gap-2">
            <div className="font-serif text-lg font-bold text-deepNavy truncate flex-1">
              {data.title}
            </div>
            {/* Rating Badge */}
            <div className="flex items-center gap-1 text-deepNavy shrink-0">
               <Star size={14} className="fill-goldAccent text-goldAccent" />
               <span className="text-sm font-bold">
                 {data.averageRating ? data.averageRating.toFixed(1) : "New"}
               </span>
            </div>
          </div>
          
          {/* Location */}
          <div className="flex items-center gap-1 font-light text-gray-500 text-xs uppercase tracking-wider mt-1 truncate">
            <MapPin size={12} className="text-goldAccent" />
            {data.location}, {data.country}
          </div>

          <div className="mt-auto pt-3 flex items-center justify-between">
            {/* Price */}
            <div className="flex flex-row items-center gap-1">
              <div className="font-semibold text-deepNavy text-lg">
                ₹ {data.price.toLocaleString('en-IN')}
              </div>
              <div className="font-light text-sm text-gray-400">/ night</div>
            </div>

            {/* Total Reviews */}
            {data.totalReviews > 0 && (
                <div className="text-xs text-gray-400 underline decoration-gray-300 underline-offset-2">
                    {data.totalReviews} reviews
                </div>
            )}
          </div>

        </div>
        
      </div>
    </Link>
  );
};

export default ListingCard;