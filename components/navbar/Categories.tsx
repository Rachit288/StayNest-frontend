'use client';

const categories = [
  "Trending", "Iconic Cities", "Mountains", "Castles", "Amazing Pools", 
  "Camping", "Farms", "Arctic", "Domes", "Boats"
];

export default function Categories() {
  return (
    <div className="pt-4 pb-8 flex flex-row items-center justify-between overflow-x-auto gap-4 scrollbar-hide">
      {categories.map((item) => (
        <button 
          key={item}
          className={`
            px-6 py-2 
            rounded-full 
            border 
            text-sm 
            font-medium 
            whitespace-nowrap 
            transition-all
            ${item === 'Trending' 
              ? 'bg-navy text-gold border-navy' // Active State
              : 'bg-transparent text-navy/70 border-navy/20 hover:border-navy hover:text-navy'} // Inactive State
          `}
        >
          {item}
        </button>
      ))}
    </div>
  );
}