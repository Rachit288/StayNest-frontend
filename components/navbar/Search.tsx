'use client';

import { Search as SearchIcon } from 'lucide-react';

export default function Search() {
  return (
    <div className="relative group">
      <input 
        type="text" 
        placeholder="Search destinations..." 
        className="
          bg-deepNavy/50 
          text-creamWhite 
          placeholder-gray-400 
          border border-white/10
          group-hover:border-goldAccent/50
          rounded-sm 
          px-4 py-2 
          pl-10 
          w-64 
          text-sm
          focus:outline-none 
          focus:border-goldAccent 
          focus:ring-1 
          focus:ring-goldAccent
          transition-all duration-300
          font-sans tracking-wide
        "
      />
      <SearchIcon 
        className="absolute left-3 top-2.5 h-4 w-4 text-gray-400 group-hover:text-goldAccent transition-colors" 
      />
    </div>
  );
}