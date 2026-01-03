'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { User, Bell, LogOutIcon, LayoutDashboard, Loader2, Home, MessageCircle, PlusCircle } from 'lucide-react';
import Search from './Search';
import { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/context/AuthContext';
import api from '@/lib/axios';
import { useSocket } from '@/context/SocketContext';

const formatTimeAgo = (dateString: string) => {
  const date = new Date(dateString);
  const now = new Date();
  const minutes = Math.floor((now.getTime() - date.getTime()) / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  return `${Math.floor(hours / 24)}d`;
}

export default function Navbar() {
  const { user, logout } = useAuth();
  const { socket } = useSocket();
  const [userInitial, setUserInitial] = useState('?');

  useEffect(() => {
    if (user) {
      // We check for 'username' or 'email'. 
      // We also handle the edge case where user might be nested (e.g. user.user)
      const name = user.username || (user as any).user?.username;
      const email = user.email || (user as any).user?.email;
      
      const char = name?.charAt(0) || email?.charAt(0) || '?';
      setUserInitial(char);
    } else {
      setUserInitial('?');
    }
  }, [user]);

  const pathname = usePathname();
  const router = useRouter();
  const isMain = pathname === '/'; // True if on Home Page

  // Optional: Handle scroll effect on Home page (Transparent -> Solid)
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [miniNotifications, setMiniNotifications] = useState<any[]>([]);
  const [notifLoading, setNotifLoading] = useState(false);

  const notifRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 50) setIsScrolled(true);
      else setIsScrolled(false);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const fetchUnreadCount = async () => {
    if (!user) return;
    try {
      const { data } = await api.get('/notifications/unread-count');
      setUnreadCount(data.count);
    } catch (err) { console.error(err); }
  };

  useEffect(() => {
    fetchUnreadCount();
  }, [user]);

  useEffect(() => {
    if (!socket) return;

    const handleNewNotification = (data: any) => {
      setUnreadCount((prev) => prev + 1);

      if (isNotifOpen) {
        setMiniNotifications((prev) => [data, ...prev].slice(0, 5));
      }
    };

    socket.on('receive_notification', handleNewNotification);

    return () => {
      socket.off('receive_notification', handleNewNotification);
    }
  }, [socket, isNotifOpen]);

  useEffect(() => {
    if (isNotifOpen && user) {
      setNotifLoading(true);
      api.get('/notifications', { params: { limit: 5 } }) // Fetch top 5
        .then(({ data }) => setMiniNotifications(data.notifications))
        .catch(console.error)
        .finally(() => setNotifLoading(false));
    }
  }, [isNotifOpen, user]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setIsNotifOpen(false);
      }
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleNotificationClick = async (note: any) => {
    try {
      if (!note.isRead) {
        await api.patch(`/notifications/${note._id}/read`);
        setUnreadCount(prev => Math.max(0, prev - 1));
        setMiniNotifications(prev => prev.map(n => n._id === note._id ? { ...n, isRead: true } : n));
      }
      setIsNotifOpen(false);
      // Redirect Logic
      if (note.relatedModel === 'Booking') router.push('/dashboard');
      else if (note.relatedModel === 'Listing' && note.relatedId) router.push(`/listings/${note.relatedId._id}`);
      else router.push('/notifications');
    } catch (err) { console.error(err); }
  };

  // Dynamic Classes
  const navBackground = isMain
    ? (isScrolled ? 'bg-deepNavy shadow-md py-4' : 'bg-transparent py-6')
    : 'bg-deepNavy shadow-md py-4';

  const textColor = isMain && !isScrolled ? 'text-white' : 'text-creamWhite';
  return (
    <nav className={`fixed w-full z-2000 transition-all duration-500 ${navBackground}`}>
      <div className="max-w-630 mx-auto xl:px-20 md:px-10 sm:px-2 px-6">
        <div className="flex flex-row items-center justify-between gap-3 md:gap-0">

          {/* 1. LOGO */}
          <Link href="/" className="flex items-center gap-2">
            <span className={`font-serif text-2xl font-bold tracking-wider ${textColor}`}>
              StayNest<span className="text-goldAccent">.</span>
            </span>
          </Link>

          {/* 2. RIGHT ACTIONS */}
          <div className="flex items-center gap-6">

            {/* SEARCH: Show ONLY on inner pages (or if scrolled on home) */}
            {(!isMain || isScrolled) && (
              <div className="hidden md:block animate-fade-in-up">
                <Search />
              </div>
            )}

            {/* DYNAMIC AUTH SECTION */}
            {user ? (
              <div className="flex items-center gap-4 md:gap-6 relative">

                {/* HOST YOUR HOME (Create Listing) */}
                <Link
                  href="/create"
                  className={`hidden md:block text-xs font-bold uppercase tracking-widest hover:text-goldAccent transition-colors ${textColor}`}
                >
                  Host your home
                </Link>

                {/* INBOX (Only for Auth Users) */}
                <Link href="/inbox" className={`relative hover:text-goldAccent transition-colors focus:outline-none ${textColor}`}>
                  <MessageCircle className="w-5 h-5" />
                </Link>

                {/* NOTIFICATIONS */}
                <div className="relative" ref={notifRef}>
                  <button
                    onClick={() => { setIsNotifOpen(!isNotifOpen); setIsMenuOpen(false); }}
                    className={`relative hover:text-goldAccent transition-colors focus:outline-none ${textColor} top-1`}
                  >
                    <Bell className="w-5 h-5" />
                    {unreadCount > 0 && (
                      <span className="absolute -top-1.5 -right-1.5 bg-goldAccent text-deepNavy text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center animate-pulse">
                        {unreadCount > 9 ? '9+' : unreadCount}
                      </span>
                    )}
                  </button>

                  {isNotifOpen && (
                    <div className="absolute right-0 top-12 w-80 bg-white rounded-lg shadow-2xl border border-gray-100 z-50 animate-fade-in-up origin-top-right overflow-hidden">
                      {/* Header */}
                      <div className="px-4 py-3 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                        <h3 className="font-bold text-deepNavy text-sm">Notifications</h3>
                        {unreadCount > 0 && <span className="text-[10px] font-bold text-goldAccent bg-deepNavy px-2 py-0.5 rounded-full">{unreadCount} New</span>}
                      </div>

                      {/* List */}
                      <div className="max-h-[300px] overflow-y-auto">
                        {notifLoading ? (
                          <div className="py-8 flex justify-center"><Loader2 className="animate-spin text-mutedGrey w-5 h-5" /></div>
                        ) : miniNotifications.length === 0 ? (
                          <div className="py-8 text-center text-xs text-mutedGrey">No new notifications</div>
                        ) : (
                          miniNotifications.map(note => (
                            <div
                              key={note._id}
                              onClick={() => handleNotificationClick(note)}
                              className={`px-4 py-3 border-b border-gray-50 cursor-pointer hover:bg-[#F4ECD8]/20 transition-colors flex gap-3 ${!note.isRead ? 'bg-[#F4ECD8]/10' : ''}`}
                            >
                              <div className="mt-1 relative">
                                {!note.isRead && <div className="absolute -top-1 -left-1 w-2 h-2 bg-goldAccent rounded-full border-2 border-white"></div>}
                                {note.sender?.avatar ? (
                                  <img src={note.sender.avatar} className="w-8 h-8 rounded-full object-cover" />
                                ) : (
                                  <div className="w-8 h-8 rounded-full bg-deepNavy/5 flex items-center justify-center text-deepNavy">
                                    <Bell size={14} />
                                  </div>
                                )}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className={`text-xs truncate ${!note.isRead ? 'font-bold text-deepNavy' : 'text-mutedGrey'}`}>
                                  {note.message}
                                </p>
                                <p className="text-[10px] text-gray-400 mt-1">{formatTimeAgo(note.createdAt)}</p>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                      <Link
                        href="/notifications"
                        onClick={() => setIsNotifOpen(false)}
                        className="block text-center py-3 text-xs font-bold uppercase tracking-widest text-deepNavy hover:bg-gray-50 hover:text-goldAccent transition-colors border-t border-gray-100"
                      >
                        See All Activity
                      </Link>
                    </div>
                  )}
                </div>

                {/* PROFILE DROPDOWN */}
                <div className="relative" ref={menuRef}>
                  <button
                    onClick={() => { setIsMenuOpen(!isMenuOpen); setIsNotifOpen(false); }}
                    className="flex items-center gap-2 focus:outline-none hover:scale-105 transition-transform"
                  >
                    <div className="w-9 h-9 rounded-full bg-gradient-to-br from-goldAccent to-[#F4ECD8] text-deepNavy flex items-center justify-center font-bold text-sm shadow-md border-2 border-transparent hover:border-white/20">
                      {userInitial.toUpperCase()}
                    </div>
                  </button>

                  {isMenuOpen && (
                    <div className="absolute right-0 top-12 w-56 bg-white rounded-lg shadow-xl py-2 z-50 border border-gray-100 animate-fade-in-up origin-top-right">
                      <div className="px-4 py-3 border-b border-gray-100 mb-2">
                        <p className="text-sm font-bold text-deepNavy truncate">{user.username}</p>
                        <p className="text-xs text-mutedGrey truncate">{user.email}</p>
                      </div>

                      {/* --- MENU ITEMS --- */}

                      <Link href="/dashboard" onClick={() => setIsMenuOpen(false)} className="flex items-center px-4 py-2.5 text-sm text-deepNavy hover:bg-[#F4ECD8] hover:text-deepNavy transition-colors font-medium">
                        <LayoutDashboard className="w-4 h-4 mr-3 text-goldAccent" /> Dashboard
                      </Link>

                      <Link href="/create" onClick={() => setIsMenuOpen(false)} className="flex md:hidden items-center px-4 py-2.5 text-sm text-deepNavy hover:bg-[#F4ECD8] hover:text-deepNavy transition-colors font-medium">
                        <PlusCircle className="w-4 h-4 mr-3 text-goldAccent" /> Host your home
                      </Link>

                      <Link href="/inbox" onClick={() => setIsMenuOpen(false)} className="flex md:hidden items-center px-4 py-2.5 text-sm text-deepNavy hover:bg-[#F4ECD8] hover:text-deepNavy transition-colors font-medium">
                        <MessageCircle className="w-4 h-4 mr-3 text-goldAccent" /> Inbox
                      </Link>

                      <Link href="/notifications" onClick={() => setIsMenuOpen(false)} className="flex md:hidden items-center px-4 py-2.5 text-sm text-deepNavy hover:bg-[#F4ECD8] hover:text-deepNavy transition-colors font-medium">
                        <Bell className="w-4 h-4 mr-3 text-goldAccent" /> Notifications
                      </Link>

                      <button onClick={(e) => { e.preventDefault(); setIsMenuOpen(false); logout(); }} className="w-full text-left flex items-center px-4 py-2.5 text-sm text-red-500 hover:bg-red-50 transition-colors font-medium mt-2 border-t border-gray-100">
                        <LogOutIcon className="w-4 h-4 mr-3" /> Sign Out
                      </button>
                    </div>
                  )}
                </div>

              </div>
            ) : (
              // NON-AUTH VIEW
              <div className="flex items-center gap-6">
                <Link href={`/login?from=${encodeURIComponent(pathname)}`} className={`hidden md:block text-sm font-bold uppercase tracking-widest hover:text-goldAccent transition-colors ${textColor}`}>
                  Sign In
                </Link>
                <Link href="/signup" className="bg-goldAccent text-deepNavy px-6 py-2.5 uppercase text-[10px] font-bold tracking-[0.15em] hover:bg-white hover:text-deepNavy transition-all shadow-md rounded-sm">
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