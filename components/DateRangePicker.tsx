'use client';

import React, { useState, useEffect, useRef } from 'react';
import { MoveLeft, MoveRight, Loader2, User, Edit, Trash2, Calendar } from 'lucide-react';

interface DateRangePickerProps {
  startDate: Date | null;
  endDate: Date | null;
  onDatesChange: (start: Date | null, end: Date | null) => void;
  blockedDates?: Date[];

  // Optional features
  mode?: 'inline' | 'sidebar'; // New: controls layout mode
  showGuests?: boolean;
  maxGuests?: number;
  guests?: number;
  onGuestsChange?: (num: number) => void;

  pricePerNight?: number;
  showPricing?: boolean;
  onReserve?: () => void;
  loading?: boolean;

  // Owner controls (only for sidebar mode)
  isOwner?: boolean;
  onEdit?: () => void;
  onDelete?: () => void;
  deleting?: boolean;
}

export default function DateRangePicker({
  startDate,
  endDate,
  onDatesChange,
  blockedDates = [],
  mode = 'sidebar', // default to full sidebar (listing page)
  showGuests = false,
  maxGuests = 4,
  guests = 1,
  onGuestsChange,
  pricePerNight = 0,
  showPricing = false,
  onReserve,
  loading = false,
  isOwner = false,
  onEdit,
  onDelete,
  deleting = false,
}: DateRangePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [currentDate, setCurrentDate] = useState(new Date());
  const containerRef = useRef<HTMLDivElement>(null);

  const nights = startDate && endDate
    ? Math.ceil(Math.abs(endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24))
    : 0;
  const subtotal = nights * pricePerNight;
  const fee = Math.round(subtotal * 0.04);
  const total = subtotal + fee;

  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  const changeMonth = (offset: number) => {
    const today = new Date();
    today.setDate(1);
    const newDate = new Date(currentDate);
    newDate.setMonth(newDate.getMonth() + offset);

    if (
      newDate.getFullYear() < today.getFullYear() ||
      (newDate.getFullYear() === today.getFullYear() && newDate.getMonth() < today.getMonth())
    ) {
      return;
    }
    setCurrentDate(newDate);
  };

  const isSameDay = (d1: Date, d2: Date) =>
    d1.getFullYear() === d2.getFullYear() &&
    d1.getMonth() === d2.getMonth() &&
    d1.getDate() === d2.getDate();

  const isBooked = (date: Date) => blockedDates.some(d => isSameDay(d, date));

  const handleDateClick = (date: Date) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (date < today || isBooked(date)) return;

    if (!startDate || (startDate && endDate)) {
      onDatesChange(date, null);
    } else {
      if (date < startDate) {
        onDatesChange(date, null);
      } else {
        onDatesChange(startDate, date);
        if (mode === 'inline') setIsOpen(false); // Auto-close in inline mode
      }
    }
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const renderCalendarDays = () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const startDayIndex = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const days = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let i = 0; i < startDayIndex; i++) days.push(<div key={`pad-${i}`} />);
    for (let i = 1; i <= daysInMonth; i++) {
      const date = new Date(year, month, i);
      const isPast = date < today;
      const booked = isBooked(date);

      let classes = "aspect-square flex items-center justify-center cursor-pointer rounded-full text-sm transition-all ";

      if (isPast || booked) {
        classes += "text-gray-300 cursor-not-allowed";
      } else {
        classes += "hover:bg-[#F4ECD8] hover:text-deepNavy ";

        const isStart = startDate && isSameDay(date, startDate);
        const isEnd = endDate && isSameDay(date, endDate);
        const isRange = startDate && endDate && date > startDate && date < endDate;

        if (isStart || isEnd) {
          classes += "bg-deepNavy text-goldAccent font-bold ";
          if (isStart) classes += "rounded-r-none ";
          if (isEnd) classes += "rounded-l-none ";
        } else if (isRange) {
          classes += "bg-[#F4ECD8] text-deepNavy rounded-none ";
        }
      }

      days.push(
        <div
          key={i}
          className={classes}
          onClick={() => !isPast && !booked && handleDateClick(date)}
        >
          {i}
        </div>
      );
    }
    return days;
  };

  // === INLINE MODE (Search Results Header) ===
  if (mode === 'inline') {
    return (
      <div className="relative" ref={containerRef}>
        <div
          className="flex items-center gap-2 cursor-pointer px-2 py-1 hover:bg-gray-100 rounded-lg transition-colors"
          onClick={() => setIsOpen(!isOpen)}
        >
          <Calendar className="text-goldAccent left-0 w-4 h-4" />
          <div className="text-sm font-medium text-deepNavy">
            {startDate && endDate
              ? `${startDate.toLocaleDateString()} - ${endDate.toLocaleDateString()}`
              : startDate
              ? `${startDate.toLocaleDateString()} - Add checkout`
              : "Add dates"}
          </div>
        </div>

        {isOpen && (
          <div className="absolute top-full left-0 mt-2 bg-white border border-gray-200 rounded-lg shadow-xl p-4 z-50 w-80">
            <div className="flex justify-between items-center mb-4">
              <button
                onClick={() => changeMonth(-1)}
                disabled={currentDate.getMonth() === new Date().getMonth() && currentDate.getFullYear() === new Date().getFullYear()}
                className={`p-2 rounded-full ${currentDate.getMonth() === new Date().getMonth() && currentDate.getFullYear() === new Date().getFullYear()
                  ? 'text-gray-300 cursor-not-allowed'
                  : 'hover:bg-[#F4ECD8] hover:text-goldAccent'
                }`}
              >
                <MoveLeft size={18} />
              </button>
              <span className="font-bold font-serif">
                {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
              </span>
              <button onClick={() => changeMonth(1)} className="p-2 rounded-full hover:bg-[#F4ECD8] hover:text-goldAccent">
                <MoveRight size={18} />
              </button>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-[#6A6A6A] mb-2 uppercase">
              <div>Su</div><div>Mo</div><div>Tu</div><div>We</div><div>Th</div><div>Fr</div><div>Sa</div>
            </div>

            <div className="grid grid-cols-7 gap-1">{renderCalendarDays()}</div>
          </div>
        )}
      </div>
    );
  }

  // === SIDEBAR MODE (Listing Details Page) ===
  return (
    <div className="bg-white p-8 shadow-xl border-t-4 border-goldAccent" ref={containerRef}>
      {/* Price Header */}
      <div className="mb-8">
        <span className="text-4xl font-serif">₹{pricePerNight.toLocaleString('en-IN')}</span>
        <span className="text-xs uppercase tracking-widest text-mutedGrey ml-2">/ night</span>
      </div>

      {/* Owner Controls */}
      {isOwner ? (
        <div className="space-y-4">
          <div className="p-4 bg-gray-50 border border-gray-200 rounded text-center mb-6">
            <p className="text-sm font-bold text-deepNavy mb-1">Owner Controls</p>
            <p className="text-xs text-mutedGrey">Manage your property details below.</p>
          </div>

          {onEdit && (
            <button
              onClick={onEdit}
              className="w-full bg-white border border-deepNavy text-deepNavy py-4 font-bold uppercase text-[10px] tracking-[0.2em] hover:bg-deepNavy hover:text-white transition-all flex items-center justify-center gap-2"
            >
              <Edit size={14} /> Edit Listing
            </button>
          )}

          {onDelete && (
            <button
              onClick={onDelete}
              disabled={deleting}
              className="w-full bg-red-50 text-red-600 border border-red-200 py-4 font-bold uppercase text-[10px] tracking-[0.2em] hover:bg-red-600 hover:text-white transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {deleting ? <Loader2 className="animate-spin w-4 h-4" /> : <Trash2 size={14} />}
              Delete Listing
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Check-in / Check-out */}
          <div
            className="flex border border-gray-200 cursor-pointer rounded-sm overflow-hidden mb-4"
            onClick={() => setIsOpen(!isOpen)}
          >
            <div className="w-1/2 p-3 border-r border-gray-200">
              <label className="block text-[10px] font-bold uppercase text-deepNavy tracking-widest">Check-in</label>
              <div className="text-sm font-serif text-[#6A6A6A]">
                {startDate ? startDate.toLocaleDateString() : 'Select Date'}
              </div>
            </div>
            <div className="w-1/2 p-3">
              <label className="block text-[10px] font-bold uppercase text-deepNavy tracking-widest">Check-out</label>
              <div className="text-sm font-serif text-[#6A6A6A]">
                {endDate ? endDate.toLocaleDateString() : 'Select Date'}
              </div>
            </div>
          </div>

          {/* Calendar Dropdown */}
          {isOpen && (
            <div className="bg-white border border-gray-200 p-6 rounded-lg mb-4 z-50">
              <div className="flex justify-between items-center mb-4">
                <button
                  onClick={() => changeMonth(-1)}
                  disabled={currentDate.getMonth() === new Date().getMonth() && currentDate.getFullYear() === new Date().getFullYear()}
                  className={`p-2 rounded-full ${currentDate.getMonth() === new Date().getMonth() && currentDate.getFullYear() === new Date().getFullYear()
                    ? 'text-gray-300 cursor-not-allowed'
                    : 'hover:bg-[#F4ECD8] hover:text-goldAccent'
                  }`}
                >
                  <MoveLeft size={18} />
                </button>
                <span className="font-bold font-serif">
                  {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
                </span>
                <button onClick={() => changeMonth(1)} className="p-2 rounded-full hover:bg-[#F4ECD8] hover:text-goldAccent">
                  <MoveRight size={18} />
                </button>
              </div>
              <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-[#6A6A6A] mb-2 uppercase">
                <div>Su</div><div>Mo</div><div>Tu</div><div>We</div><div>Th</div><div>Fr</div><div>Sa</div>
              </div>
              <div className="grid grid-cols-7 gap-1">{renderCalendarDays()}</div>
            </div>
          )}

          {/* Guests */}
          {showGuests && onGuestsChange && (
            <div className="border border-gray-200 p-3 mb-6">
              <label className="block text-[10px] uppercase font-bold text-deepNavy tracking-widest mb-1">Guests</label>
              <select
                value={guests}
                onChange={(e) => onGuestsChange(Number(e.target.value))}
                className="w-full bg-transparent border-none outline-none font-serif text-sm"
              >
                {Array.from({ length: maxGuests }, (_, i) => {
                  const count = i + 1;
                  return (
                    <option key={count} value={count}>
                      {count} {count === 1 ? "Adult" : "Adults"}
                    </option>
                  );
                })}
              </select>
            </div>
          )}

          {/* Reserve Button */}
          {onReserve && (
            <button
              onClick={onReserve}
              disabled={loading || nights === 0}
              className="w-full bg-deepNavy text-white py-5 font-bold uppercase text-[10px] tracking-[0.2em] hover:bg-goldAccent hover:text-deepNavy transition-all duration-300 shadow-xl disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {loading ? <Loader2 className="animate-spin w-4 h-4" /> : "Reserve Now"}
            </button>
          )}

          {/* Pricing */}
          {showPricing && nights > 0 && (
            <div className="mt-8 pt-6 border-t space-y-3">
              <div className="flex justify-between text-sm text-[#6A6A6A]">
                <span>₹{pricePerNight.toLocaleString()} × {nights} nights</span>
                <span>₹{subtotal.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-sm text-mutedGrey">
                <span>Service Fee</span>
                <span>₹{fee.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-base font-bold text-deepNavy pt-4 border-t">
                <span>Total</span>
                <span>₹{total.toLocaleString()}</span>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}