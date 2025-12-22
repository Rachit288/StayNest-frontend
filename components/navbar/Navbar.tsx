'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { User, Bell, LogOutIcon, LayoutDashboard } from 'lucide-react';
import Search from './Search';
import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const userInitial =
    user?.username?.charAt(0) ||
    user?.email?.charAt(0) ||
    '?';
  const pathname = usePathname();
  const isMain = pathname === '/'; // True if on Home Page

  // Optional: Handle scroll effect on Home page (Transparent -> Solid)
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 50) setIsScrolled(true);
      else setIsScrolled(false);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Dynamic Classes
  const navBackground = isMain
    ? (isScrolled ? 'bg-deepNavy shadow-md py-4' : 'bg-transparent py-6')
    : 'bg-deepNavy shadow-md py-4';

  const textColor = isMain && !isScrolled ? 'text-white' : 'text-creamWhite';

  return (
    <nav className={`fixed w-full z-[2000] transition-all duration-500 ${navBackground}`}>
      <div className="max-w-[2520px] mx-auto xl:px-20 md:px-10 sm:px-2 px-6">
        <div className="flex flex-row items-center justify-between gap-3 md:gap-0">

          {/* 1. LOGO */}
          <Link href="/" className="flex items-center gap-2">
            <span className={`font-serif text-2xl font-bold tracking-wider ${textColor}`}>
              StayNest<span className="text-goldAccent">.</span>
            </span>
          </Link>

          {/* 2. CENTER LINKS (Hidden on Mobile) */}
          <div className="hidden md:flex gap-8 text-sm font-medium tracking-wide">
            {/* Only show links if we are NOT on the main page, or if scrolled. 
                 On main page hero, we might want to hide them to keep focus on the image, 
                 or keep them. Let's keep them for consistency. */}
            {['Destinations', 'Curated Stays', 'Experiences', 'Magazine'].map((item) => (
              <Link
                key={item}
                href="#"
                className={`${textColor} hover:text-goldAccent transition-colors uppercase text-xs tracking-widest`}
              >
                {item}
              </Link>
            ))}
          </div>

          {/* 3. RIGHT ACTIONS */}
          <div className="flex items-center gap-6">

            {/* SEARCH: Show ONLY on inner pages (or if scrolled on home) */}
            {(!isMain || isScrolled) && (
              <div className="hidden md:block animate-fade-in-up">
                <Search />
              </div>
            )}

            {/* DYNAMIC AUTH SECTION */}
            {user ? (
              // --- LOGGED IN VIEW ---
              <div className="flex items-center gap-4 relative">
                {/* Notification Bell */}
                <button className={`relative hover:text-goldAccent ${textColor}`}>
                  <Bell className="w-5 h-5" />
                  <span className="absolute -top-1 -right-1 bg-goldAccent text-deepNavy text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">2</span>
                </button>

                {/* Profile Dropdown Trigger */}
                <button onClick={() => setIsMenuOpen(!isMenuOpen)} className="flex items-center gap-2 focus:outline-none">
                  <div className="w-8 h-8 rounded-full bg-goldAccent text-deepNavy flex items-center justify-center font-bold">
                    {userInitial.toUpperCase()}
                  </div>
                </button>

                {/* Dropdown Menu */}
                {isMenuOpen && (
                  <div className="absolute right-0 top-12 w-48 bg-white rounded-md shadow-xl py-1 z-50 ring-1 ring-black ring-opacity-5">
                    <div className="px-4 py-2 border-b border-gray-100">
                      <p className="text-sm font-bold text-deepNavy">{user.username}</p>
                      <p className="text-xs text-gray-500 truncate">{user.email}</p>
                    </div>
                    <Link href="/dashboard" className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-creamWhite hover:text-deepNavy">
                      <LayoutDashboard className="w-4 h-4 mr-2" /> Dashboard
                    </Link>
                    <button onClick={(e) => {
                      e.preventDefault(); // Prevent any weird bubbling
                      setIsMenuOpen(false); // Close the menu immediately
                      logout(); // Call auth logout
                    }} className="w-full text-left flex items-center px-4 py-2 text-sm text-red-600 hover:bg-red-50">
                      <LogOutIcon className="w-4 h-4 mr-2" /> Logout
                    </button>
                  </div>
                )}
              </div>
            ) : (
              // --- GUEST VIEW ---
              <div className="flex items-center gap-4">
                <Link href="/login" className={`hidden md:block text-sm font-medium hover:text-goldAccent ${textColor}`}>
                  Sign In
                </Link>
                <Link href="/signup" className="bg-goldAccent text-deepNavy px-5 py-2 uppercase text-xs font-bold tracking-widest hover:bg-white transition-colors rounded-sm">
                  Join Now
                </Link>
              </div>
            )}
          </div>

        </div>
      </div>
    </nav>
  );
}