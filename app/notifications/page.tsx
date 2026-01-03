'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import api from '@/lib/axios';
import { useAuth } from '@/context/AuthContext';
import {
  Bell, Tag, CalendarCheck, Plane, MessageSquare, Star,
  Heart, Trash2, CheckCheck, Loader2, ArrowRight, X
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useSocket } from '@/context/SocketContext';

// --- Types ---
interface RelatedEntity {
  _id: string;
  title?: string;
  image?: { url: string };
  status?: string;
  startDate?: string;
  endDate?: string;
}

interface Notification {
  _id: string;
  type: string;
  message: string;
  isRead: boolean;
  createdAt: string;
  sender?: {
    username: string;
    avatar?: string;
  };
  relatedId?: RelatedEntity;
  relatedModel?: string;
}

interface PaginationMeta {
  total: number;
  unreadTotal: number;
  page: number;
  pages: number;
}

const getBucketForType = (type: string) => {
  if (["BOOKING_REQUEST", "BOOKING_CONFIRMED", "PAYMENT_RECEIVED", "CANCELLED", "REMINDER"].includes(type)) return 'transactional';
  if (["NEW_MESSAGE", "NEW_REVIEW", "REVIEW_REQUEST"].includes(type)) return 'social';
  if (["WISHLIST_ALERT", "PRICE_DROP", "AI_RECOMMENDATION"].includes(type)) return 'discovery';
  return 'all';
};

export default function NotificationsPage() {
  const { socket } = useSocket();
  const { user } = useAuth();
  const router = useRouter();

  // --- State ---
  const [activeBucket, setActiveBucket] = useState<'all' | 'transactional' | 'social' | 'discovery'>('all');
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  // --- Helpers ---
  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (seconds < 60) return 'Just now';
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days}d ago`;
    return date.toLocaleDateString();
  };

  const getIconForType = (type: string) => {
    switch (type) {
      case 'PRICE_DROP': return <Tag className="text-green-600" size={18} />;
      case 'BOOKING_REQUEST': return <CalendarCheck className="text-deepNavy" size={18} />;
      case 'BOOKING_CONFIRMED': return <Plane className="text-white" size={18} />;
      case 'NEW_MESSAGE': return <MessageSquare className="text-goldAccent" size={18} />;
      case 'NEW_REVIEW': return <Star className="text-goldAccent" size={18} />;
      case 'WISHLIST_ALERT': return <Heart className="text-red-500" size={18} />;
      default: return <Bell className="text-mutedGrey" size={18} />;
    }
  };

  const getIconBg = (type: string) => {
    switch (type) {
      case 'PRICE_DROP': return 'bg-green-100';
      case 'BOOKING_REQUEST': return 'bg-[#F4ECD8]'; // Cream
      case 'BOOKING_CONFIRMED': return 'bg-deepNavy';
      case 'NEW_MESSAGE': return 'bg-deepNavy';
      case 'NEW_REVIEW': return 'bg-[#F4ECD8]';
      case 'WISHLIST_ALERT': return 'bg-red-100';
      default: return 'bg-gray-100';
    }
  };

  // --- API Calls ---
  const fetchNotifications = async (bucket?: string) => {
    setLoading(true);
    try {
      const params: any = { limit: 20 };
      if (bucket && bucket !== 'all') params.bucket = bucket;

      const { data } = await api.get('/notifications', { params });

      setNotifications(data.notifications);
      setMeta(data.meta);
    } catch (error) {
      console.error("Failed to fetch notifications", error);
      toast.error("Could not load notifications.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) fetchNotifications(activeBucket);
  }, [activeBucket, user]);

  useEffect(() => {
    if (!socket) return;

    const handleNewNotification = (newNote: Notification) => {
      const noteBucket = getBucketForType(newNote.type);

      if (activeBucket === 'all' || activeBucket === noteBucket) {
        setNotifications((prev) => [newNote, ...prev]);
        setMeta((prev) => prev ? ({
          ...prev,
          unreadTotal: prev.unreadTotal + 1,
          total: prev.total + 1
        }) : null);
      }
    };

    socket.on('receive_notification', handleNewNotification);

    return () => {
      socket.off('receive_notification', handleNewNotification);
    }
  }, [socket, activeBucket]);

  const markAsRead = async (id: string, isRead: boolean) => {
    if (isRead) return; // Don't call API if already read
    try {
      // Optimistic Update
      setNotifications(prev => prev.map(n => n._id === id ? { ...n, isRead: true } : n));
      setMeta(prev => prev ? { ...prev, unreadTotal: Math.max(0, prev.unreadTotal - 1) } : null);

      await api.patch(`/notifications/${id}/read`);
    } catch (error) {
      console.error("Failed to mark as read", error);
    }
  };

  const markAllRead = async () => {
    if (!meta || meta.unreadTotal === 0) return;
    setActionLoading(true);
    try {
      await api.patch(`/notifications/mark-all-read`);

      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      setMeta(prev => prev ? { ...prev, unreadTotal: 0 } : null);
      toast.success("All caught up!");
    } catch (error) {
      console.error("Failed to mark all read", error);
      toast.error("Action failed.");
    } finally {
      setActionLoading(false);
    }
  };

  const deleteNotification = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm("Remove this notification?")) return;

    try {
      setNotifications(prev => prev.filter(n => n._id !== id));
      await api.delete(`/notifications/${id}`);
      toast.success("Notification removed.");
    } catch (error) {
      console.error("Failed to delete", error);
      toast.error("Could not delete.");
    }
  };

  const handleNotificationClick = (note: Notification) => {
    markAsRead(note._id, note.isRead);
    // Logic to redirect based on type
    if (note.relatedModel === 'Booking') router.push('/dashboard'); 
    else if(note.relatedModel === 'Message') router.push('/inbox');
    else if (note.relatedModel === 'Listing' && note.relatedId) router.push(`/listings/${note.relatedId._id}`);
     
  };

  // --- Render ---
  if (!user) return null; // Or redirect via middleware

  return (
    <div className="min-h-screen bg-[#FAFAFA] font-sans text-deepNavy selection:bg-goldAccent selection:text-white pb-20">

      {/* Navigation (Simple version for clean page) */}
      <nav className="w-full h-20 bg-white border-b border-gray-200 flex items-center justify-between px-6 lg:px-12 sticky top-0 z-50">
        <Link href="/" className="font-serif text-2xl font-bold tracking-wider hover:text-goldAccent transition-colors">
          StayNest<span className="text-goldAccent">.</span>
        </Link>
        <div className="flex items-center gap-4">
          <Link href="/dashboard" className="text-xs font-bold uppercase tracking-widest text-mutedGrey hover:text-deepNavy transition-colors">
            Dashboard
          </Link>
        </div>
      </nav>

      <main className="container mx-auto px-4 lg:px-12 py-12 max-w-4xl">

        {/* Header Section */}
        <div className="flex flex-col md:flex-row justify-between items-end mb-8 gap-4 animate-fade-in-up">
          <div>
            <h1 className="font-serif text-4xl text-deepNavy mb-2">Notifications</h1>
            <p className="text-mutedGrey">
              You have <span className="font-bold text-deepNavy">{meta?.unreadTotal || 0}</span> unread alerts.
            </p>
          </div>
          <button
            onClick={markAllRead}
            disabled={actionLoading || meta?.unreadTotal === 0}
            className="text-xs font-bold uppercase tracking-widest text-deepNavy border border-deepNavy px-4 py-3 hover:bg-deepNavy hover:text-white transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {actionLoading ? <Loader2 className="animate-spin w-4 h-4" /> : <CheckCheck className="w-4 h-4" />}
            Mark all read
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-200 mb-8 overflow-x-auto no-scrollbar animate-fade-in-up" style={{ animationDelay: '100ms' }}>
          {[
            { id: 'all', label: 'All' },
            { id: 'transactional', label: 'Bookings' },
            { id: 'social', label: 'Social' },
            { id: 'discovery', label: 'Offers' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveBucket(tab.id as any)}
              className={`px-6 py-4 text-sm font-bold uppercase tracking-widest transition-all whitespace-nowrap border-b-2 ${activeBucket === tab.id
                ? 'border-deepNavy text-deepNavy'
                : 'border-transparent text-mutedGrey hover:text-deepNavy'
                }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* List Content */}
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-24 bg-white border border-gray-100 rounded animate-pulse"></div>
            ))}
          </div>
        ) : notifications.length === 0 ? (
          <div className="text-center py-24 bg-white border border-dashed border-gray-200 rounded animate-fade-in-up">
            <div className="w-16 h-16 bg-[#F4ECD8] rounded-full flex items-center justify-center mx-auto mb-4 opacity-50">
              <Bell className="text-goldAccent" size={32} />
            </div>
            <h3 className="font-serif text-xl text-deepNavy">All caught up</h3>
            <p className="text-mutedGrey mt-2">No new notifications in this category.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {notifications.map((note, index) => (
              <div
                key={note._id}
                onClick={() => handleNotificationClick(note)}
                className={`group relative bg-white border p-5 flex gap-5 transition-all hover:shadow-md cursor-pointer animate-fade-in-up ${note.isRead ? 'border-gray-100' : 'border-goldAccent/30 bg-[#F4ECD8]/10'
                  }`}
                style={{ animationDelay: `${index * 50}ms` }}
              >
                {/* Unread Indicator */}
                {!note.isRead && (
                  <div className="absolute top-5 left-2 w-1.5 h-1.5 rounded-full bg-goldAccent"></div>
                )}

                {/* Icon / Avatar */}
                <div className="flex-shrink-0 pt-1">
                  {note.sender?.avatar ? (
                    <img
                      src={note.sender.avatar}
                      alt="Sender"
                      className="w-10 h-10 rounded-full object-cover border border-gray-100"
                    />
                  ) : (
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${getIconBg(note.type)}`}>
                      {getIconForType(note.type)}
                    </div>
                  )}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-start mb-1">
                    <h4 className={`text-sm ${!note.isRead ? 'font-bold text-deepNavy' : 'text-deepNavy/80'}`}>
                      {note.relatedModel === 'Listing' && note.relatedId?.title
                        ? note.relatedId.title
                        : note.type.replace(/_/g, ' ')}
                    </h4>
                    <span className="text-[10px] text-mutedGrey whitespace-nowrap ml-2 font-medium uppercase tracking-wider">
                      {formatTimeAgo(note.createdAt)}
                    </span>
                  </div>

                  <p className="text-sm text-mutedGrey leading-relaxed line-clamp-2 pr-8">
                    {note.message}
                  </p>

                  {/* Context Action (e.g. View Booking) */}
                  {note.relatedModel === 'Booking' && (
                    <div className="mt-3">
                      <span className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-deepNavy bg-gray-50 px-3 py-1.5 rounded hover:bg-goldAccent hover:text-deepNavy transition-colors">
                        View Trip Details <ArrowRight size={10} />
                      </span>
                    </div>
                  )}
                </div>

                {/* Image Thumbnail (if listing related) */}
                {note.relatedId?.image?.url && (
                  <div className="hidden sm:block w-16 h-16 flex-shrink-0 rounded-sm overflow-hidden bg-gray-100 border border-gray-100">
                    <img
                      src={note.relatedId.image.url}
                      alt="Context"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}

                {/* Delete Action (Hover) */}
                <button
                  onClick={(e) => deleteNotification(note._id, e)}
                  className="absolute top-2 right-2 p-2 text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                  title="Remove notification"
                >
                  <X size={14} />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Load More (Conditional) */}
        {meta && meta.page < meta.pages && (
          <div className="text-center mt-10">
            <button
              onClick={() => fetchNotifications(activeBucket)} // Should add pagination logic here realistically
              className="text-xs font-bold uppercase tracking-widest text-mutedGrey border-b border-mutedGrey pb-1 hover:text-deepNavy hover:border-deepNavy transition-all"
            >
              Load Older Notifications
            </button>
          </div>
        )}

      </main>
    </div>
  );
}