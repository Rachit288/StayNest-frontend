'use client';

import { useDebounce } from '@/hooks/useDebounce';
import api from '@/lib/axios';
import { Loader2, MapPin, Search as SearchIcon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

interface Suggestion {
  place_name: string;
}

export default function Search() {
  const [term, setTerm] = useState("");
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [loading, setLoading] = useState(false);

  const router = useRouter();
  const dropdownRef = useRef<HTMLDivElement>(null);

  const debouncedTerm = useDebounce(term, 300);

  useEffect(() => {
    if (!debouncedTerm || debouncedTerm.length < 2) {
      setSuggestions([]);
      return;
    }

    const fetchSuggestions = async () => {
      setLoading(true);
      try {
        // Calls your showSuggestions backend route
        const { data } = await api.get(`/listings/suggestions`, {
          params: { location: debouncedTerm }
        });
        setSuggestions(data);
        setShowDropdown(true);
      } catch (error) {
        console.error("Failed to fetch suggestions", error);
      } finally {
        setLoading(false);
      }
    }

    fetchSuggestions();
  }, [debouncedTerm]);

  const handleSearch = (location: string) => {
    setShowDropdown(false);
    setTerm(location); // Update input to selected value
    if (location.trim()) {
      router.push(`/search?location=${encodeURIComponent(location.trim())}`);
    }
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="relative group" ref={dropdownRef}>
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
        value={term}
        onChange={(e) => {
          setTerm(e.target.value);
          if (e.target.value.length === 0) setShowDropdown(false);
        }}
        onKeyDown={(e) => e.key === 'Enter' && handleSearch(term)}
        onFocus={() => { if (suggestions.length > 0) setShowDropdown(true); }}

      />
      <div className="absolute left-3 top-2.5">
        {loading ? (
          <Loader2 className="h-4 w-4 text-goldAccent animate-spin" />
        ) : (
          <SearchIcon
            onClick={() => handleSearch(term)}
            className="h-4 w-4 text-gray-400 group-hover:text-goldAccent transition-colors cursor-pointer"
          />
        )}
      </div>

      {showDropdown && suggestions.length > 0 && (
        <div className="absolute top-full left-0 w-full mt-2 bg-white rounded-sm shadow-xl border border-gray-100 overflow-hidden z-50 animate-fade-in-up">
          <ul>
            {suggestions.map((s, idx) => (
              <li
                key={idx}
                onClick={() => handleSearch(s.place_name)}
                className="px-4 py-3 hover:bg-gray-50 cursor-pointer flex items-center gap-3 border-b border-gray-50 last:border-none transition-colors"
              >
                <div className="w-6 h-6 bg-creamWhite rounded-full flex items-center justify-center text-deepNavy shrink-0">
                  <MapPin size={12} />
                </div>
                <p className="text-xs font-bold text-deepNavy truncate">{s.place_name}</p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}