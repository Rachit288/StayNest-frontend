'use client';

import Image from "next/image";
import { Heart } from "lucide-react";

// Mock Data Type (We will replace with real Listing type later)
interface ListingCardProps {
  data: {
    title: string;
    location: string;
    price: number;
    image: string;
    category: string;
  };
}

const ListingCard: React.FC<ListingCardProps> = ({ data }) => {
  return (
    <div className="col-span-1 cursor-pointer group">
      {/* CARD CONTAINER: White bg, specific shadow, slightly rounded */}
      <div className="flex flex-col gap-2 bg-white p-3 rounded-xl shadow-sm hover:shadow-xl transition-all duration-300 border border-gold/10">
        
        {/* IMAGE REGION */}
        <div className="aspect-[4/3] w-full relative overflow-hidden rounded-lg">
          <Image
            fill
            alt="Listing"
            src={data.image}
            className="object-cover h-full w-full group-hover:scale-105 transition duration-500"
          />
          {/* Favorite Button (Top Right) */}
          <div className="absolute top-3 right-3">
             <Heart size={24} className="text-white hover:text-gold fill-black/20" />
          </div>
        </div>

        {/* INFO REGION */}
        <div className="mt-2 flex flex-col px-1 pb-1">
          {/* Title: Serif font for luxury feel */}
          <div className="font-serif text-lg font-bold text-navy truncate">
            {data.title}
          </div>
          
          {/* Location: Uppercase, spaced out */}
          <div className="font-light text-muted text-xs uppercase tracking-wider mt-1">
            {data.category} • {data.location}
          </div>

          {/* Price: Gold accent, bold */}
          <div className="flex flex-row items-center gap-1 mt-3">
            <div className="font-semibold text-navy text-lg">
              ₹ {data.price.toLocaleString('en-IN')}
            </div>
            <div className="font-light text-sm text-muted">/ night</div>
          </div>
        </div>
        
      </div>
    </div>
  );
};

export default ListingCard;