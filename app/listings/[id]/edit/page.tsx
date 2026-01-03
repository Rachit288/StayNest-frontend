'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useParams, usePathname } from 'next/navigation';
import api from '@/lib/axios';
import { useAuth } from '@/context/AuthContext';
import { 
  ChevronLeft, Upload, Check, Loader2, AlertTriangle, 
  MapPin, Home, DollarSign, Image as ImageIcon 
} from 'lucide-react';
import toast from 'react-hot-toast';

// --- Types ---
// Matches the structure returned by your backend GET /listings/:id
interface ListingData {
  title: string;
  description: string;
  price: number;
  location: string;
  country: string;
  category: string;
  maxGuests: number;
  amenities: string[];
  image: { url: string; filename: string };
  gallery: { url: string; filename: string }[];
}

export default function EditListingPage() {
  const { id } = useParams();
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const pathname = usePathname();

  // --- State ---
  const [formData, setFormData] = useState<ListingData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // File States (Separate because they are optional updates)
  const [mainImageFile, setMainImageFile] = useState<File | null>(null);
  const [galleryFiles, setGalleryFiles] = useState<FileList | null>(null);

  // --- 1. Fetch Existing Data ---
  useEffect(() => {
    // 1. Wait for Auth Context to initialize
    if (authLoading) return;

    // 2. Check Authentication
    if (!user) {
        toast.error("Please sign in to manage your listings.");
        return router.push(`/login?from=${encodeURIComponent(pathname)}`);
    }

    const fetchAndAuthorize = async () => {
      try {
        const { data } = await api.get(`/listings/${id}`);
        const listing = data.listing;

        // 3. Check Authorization (Ownership)
        // Handle case where owner might be populated object OR just ID string
        const ownerId = typeof listing.owner === 'object' ? listing.owner._id : listing.owner;

        if (ownerId !== user._id) {
            toast.error("You are not authorized to edit this sanctuary.");
            // Redirect back to public view
            return router.push(`/listings/${id}`);
        }

        // 4. Success - Set Data
        setFormData({
            ...listing,
            amenities: listing.amenities || []
        });
      } catch (err) {
        console.error(err);
        toast.error("Failed to load listing details.");
        router.push('/dashboard');
      } finally {
        setLoading(false);
      }
    };

    fetchAndAuthorize();
  }, [id, user, authLoading, router]);

  // --- 2. Handlers ---
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    if (!formData) return;
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleAmenityToggle = (amenity: string) => {
    if (!formData) return;
    const current = formData.amenities;
    const updated = current.includes(amenity)
      ? current.filter(a => a !== amenity)
      : [...current, amenity];
    setFormData({ ...formData, amenities: updated });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData) return;
    setSaving(true);

    try {
      // Create FormData for Multipart/Form-Data submission
      const data = new FormData();

      // 1. Text Fields (Nested in 'listing' object to match backend controller)
      data.append('listing[title]', formData.title);
      data.append('listing[description]', formData.description);
      data.append('listing[price]', formData.price.toString());
      data.append('listing[location]', formData.location);
      data.append('listing[country]', formData.country);
      data.append('listing[category]', formData.category);
      data.append('listing[maxGuests]', formData.maxGuests.toString());
      
      // Amenities array handling
      formData.amenities.forEach(am => data.append('listing[amenities][]', am));

      // 2. Files (Only append if user selected new ones)
      if (mainImageFile) {
        data.append('listing[image]', mainImageFile);
      }

      if (galleryFiles) {
        Array.from(galleryFiles).forEach(file => {
          data.append('listing[gallery]', file);
        });
      }

      // 3. Send PUT Request
      // Note: Do NOT set Content-Type manually with FormData; Axios/Browser handles the boundary.
      await api.put(`/listings/${id}`, data);

      toast.success("Listing updated successfully.");
      router.push(`/listings/${id}`); // Redirect to the live page

    } catch (err: any) {
      console.error(err);
      toast.error(err.response?.data?.message || "Update failed.");
    } finally {
      setSaving(false);
    }
  };

  // --- Render ---
  if (authLoading || loading || !formData) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center">
        <div className="flex flex-col items-center">
          <Loader2 className="w-12 h-12 text-goldAccent animate-spin mb-4" />
          <p className="font-serif text-deepNavy">Verifying access...</p>
        </div>
      </div>
    );
  }

  // Pre-defined list of common amenities to toggle (you can sync this with Create Page)
  const AVAILABLE_AMENITIES = ["Infinity Pool", "Private Chef", "Wine Cellar", "Helipad", "Spa", "Gym", "Smart Home", "Ocean View"];

  return (
    <div className="min-h-screen bg-[#FAFAFA] font-sans text-deepNavy selection:bg-goldAccent selection:text-white pb-24">
      
      {/* Navigation */}
      <nav className="w-full h-20 bg-white border-b border-gray-200 flex items-center justify-between px-6 lg:px-12 sticky top-0 z-50">
        <div className="font-serif text-2xl font-bold tracking-wider text-deepNavy">
          StayNest<span className="text-goldAccent">.</span>
        </div>
        <button onClick={() => router.back()} className="text-xs font-bold uppercase tracking-widest text-mutedGrey hover:text-deepNavy transition-colors">
          Cancel
        </button>
      </nav>

      <main className="container mx-auto px-6 py-12 max-w-4xl">
        
        {/* Header */}
        <div className="mb-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <span className="text-goldAccent font-bold text-xs uppercase tracking-widest mb-2 block">Management Console</span>
            <h1 className="font-serif text-4xl text-deepNavy">Edit Residence</h1>
          </div>
          {/* Status Badge */}
          <div className="flex items-center gap-2 px-4 py-2 bg-green-50 border border-green-200 rounded-full">
            <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
            <span className="text-xs font-bold uppercase text-green-800 tracking-wide">Live on StayNest</span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-12">
          
          {/* Section 1: Essentials */}
          <section className="bg-white border border-gray-200 p-8 shadow-sm">
            <h2 className="font-serif text-2xl text-deepNavy mb-6 pb-4 border-b border-gray-100 flex items-center gap-2">
                <Home className="w-5 h-5 text-goldAccent" /> Essentials
            </h2>
            
            <div className="grid grid-cols-1 gap-8">
              <div>
                <label className="block text-xs font-bold uppercase tracking-widest text-mutedGrey mb-2">Property Title</label>
                <input 
                  type="text" 
                  name="title"
                  value={formData.title}
                  onChange={handleInputChange}
                  className="w-full bg-[#FAFAFA] border border-gray-200 p-4 font-serif text-xl focus:outline-none focus:border-deepNavy transition-colors"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-widest text-mutedGrey mb-2">Category</label>
                  <select 
                    name="category" 
                    value={formData.category}
                    onChange={handleInputChange}
                    className="w-full bg-[#FAFAFA] border border-gray-200 p-4 text-sm focus:outline-none focus:border-deepNavy"
                  >
                    <option value="Architectural Gems">Architectural Gems</option>
                    <option value="Cliffside Havens">Cliffside Havens</option>
                    <option value="Private Islands">Private Islands</option>
                    <option value="Historic Castles">Historic Castles</option>
                    <option value="Urban Lofts">Urban Lofts</option>
                    <option value="Forest Retreats">Forest Retreats</option>
                    <option value="Alpine Chalets">Alpine Chalets</option>
                    <option value="Desert Oases">Desert Oases</option>
                    <option value="Vineyard Estates">Vineyard Estates</option>
                    <option value="Modern Glasshouses">Modern Glasshouses</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-widest text-mutedGrey mb-2">Max Guests</label>
                  <input 
                    type="number" 
                    name="maxGuests"
                    value={formData.maxGuests}
                    onChange={handleInputChange}
                    className="w-full bg-[#FAFAFA] border border-gray-200 p-4 text-sm focus:outline-none focus:border-deepNavy"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-widest text-mutedGrey mb-2">The Narrative</label>
                <textarea 
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  className="w-full bg-[#FAFAFA] border border-gray-200 p-4 text-sm leading-relaxed h-40 focus:outline-none focus:border-deepNavy resize-none"
                />
              </div>
            </div>
          </section>

          {/* Section 2: Location */}
          <section className="bg-white border border-gray-200 p-8 shadow-sm">
            <h2 className="font-serif text-2xl text-deepNavy mb-6 pb-4 border-b border-gray-100 flex items-center gap-2">
                <MapPin className="w-5 h-5 text-goldAccent" /> Location
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div>
                <label className="block text-xs font-bold uppercase tracking-widest text-mutedGrey mb-2">City / Region</label>
                <input 
                  type="text" 
                  name="location"
                  value={formData.location}
                  onChange={handleInputChange}
                  className="w-full bg-[#FAFAFA] border border-gray-200 p-4 text-sm focus:outline-none focus:border-deepNavy"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-widest text-mutedGrey mb-2">Country</label>
                <input 
                  type="text" 
                  name="country"
                  value={formData.country}
                  onChange={handleInputChange}
                  className="w-full bg-[#FAFAFA] border border-gray-200 p-4 text-sm focus:outline-none focus:border-deepNavy"
                />
              </div>
            </div>
          </section>

          {/* Section 3: Amenities */}
          <section className="bg-white border border-gray-200 p-8 shadow-sm">
            <h2 className="font-serif text-2xl text-deepNavy mb-6 pb-4 border-b border-gray-100">Amenities</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {AVAILABLE_AMENITIES.map((am) => (
                    <label key={am} className={`flex items-center gap-2 p-3 border cursor-pointer transition-all ${formData.amenities.includes(am) ? 'border-deepNavy bg-deepNavy/5' : 'border-gray-100 hover:border-goldAccent'}`}>
                        <input 
                            type="checkbox" 
                            checked={formData.amenities.includes(am)} 
                            onChange={() => handleAmenityToggle(am)}
                            className="accent-deepNavy"
                        />
                        <span className="text-sm font-serif">{am}</span>
                    </label>
                ))}
            </div>
          </section>

          {/* Section 4: Visuals */}
          <section className="bg-white border border-gray-200 p-8 shadow-sm">
            <h2 className="font-serif text-2xl text-deepNavy mb-6 pb-4 border-b border-gray-100 flex items-center gap-2">
                <ImageIcon className="w-5 h-5 text-goldAccent" /> Visuals
            </h2>
            
            <div className="mb-8">
              <label className="block text-xs font-bold uppercase tracking-widest text-mutedGrey mb-4">Main Cover Image</label>
              <div className="flex flex-col md:flex-row gap-6 items-start">
                <div className="w-full md:w-64 aspect-[4/3] bg-gray-100 relative overflow-hidden border border-gray-200 group">
                  {mainImageFile ? (
                    // Show Preview of New File
                    <img src={URL.createObjectURL(mainImageFile)} alt="New Cover" className="w-full h-full object-cover" />
                  ) : (
                    // Show Existing Image
                    <img src={formData.image.url} alt="Current Cover" className="w-full h-full object-cover" />
                  )}
                  <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                </div>
                <div className="flex-1">
                  <p className="text-sm text-mutedGrey mb-4">Upload a new cover image to replace the existing one.</p>
                  <label className="cursor-pointer inline-flex items-center gap-2 bg-white border border-deepNavy text-deepNavy px-6 py-3 text-xs font-bold uppercase tracking-widest hover:bg-deepNavy hover:text-white transition-all">
                    <Upload size={14} /> Choose File
                    <input type="file" className="hidden" accept="image/*" onChange={(e) => setMainImageFile(e.target.files?.[0] || null)} />
                  </label>
                  {mainImageFile && <span className="ml-3 text-sm text-green-600 font-bold flex items-center gap-1 inline-flex"><Check size={14}/> Selected</span>}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-mutedGrey mb-4">Gallery Additions</label>
              <div className="border-2 border-dashed border-gray-200 p-8 text-center hover:bg-[#FAFAFA] transition-colors cursor-pointer group" onClick={() => document.getElementById('galleryInput')?.click()}>
                <ImageIcon className="w-8 h-8 text-goldAccent mx-auto mb-2 opacity-50 group-hover:opacity-100 transition-opacity" />
                <p className="text-sm text-deepNavy font-bold">Append to Gallery</p>
                <input id="galleryInput" type="file" className="hidden" multiple accept="image/*" onChange={(e) => setGalleryFiles(e.target.files)} />
              </div>
              {galleryFiles && (
                <div className="mt-4 text-sm text-deepNavy bg-deepNavy/5 p-2 inline-block rounded">
                  {galleryFiles.length} new files selected for upload.
                </div>
              )}
            </div>
          </section>

          {/* Section 5: Valuation */}
          <section className="bg-white border border-gray-200 p-8 shadow-sm border-l-4 border-l-goldAccent">
            <h2 className="font-serif text-2xl text-deepNavy mb-2 flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-goldAccent" /> Valuation
            </h2>
            <p className="text-sm text-mutedGrey mb-6">Updates to pricing trigger notifications to interested watchers.</p>
            
            <div className="flex items-center gap-4">
              <span className="text-3xl font-serif text-deepNavy">₹</span>
              <input 
                type="number" 
                name="price"
                value={formData.price}
                onChange={handleInputChange}
                className="w-full max-w-xs bg-white border-b-2 border-deepNavy p-2 text-4xl font-serif text-deepNavy focus:outline-none placeholder-gray-200"
              />
              <span className="text-sm font-bold uppercase tracking-widest text-mutedGrey">/ Night</span>
            </div>
          </section>

          {/* Action Bar */}
          <div className="sticky bottom-0 bg-[#FAFAFA]/90 backdrop-blur-md border-t border-gray-200 py-6 flex justify-between items-center z-40">
            <p className="text-xs text-mutedGrey hidden md:block">Changes are not live until saved.</p>
            <button 
              type="submit" 
              disabled={saving}
              className="bg-deepNavy text-white px-10 py-4 uppercase text-xs font-bold tracking-[0.2em] hover:bg-goldAccent hover:text-deepNavy transition-all shadow-lg disabled:opacity-70 disabled:cursor-not-allowed flex items-center gap-2 ml-auto"
            >
              {saving ? <><Loader2 className="animate-spin" size={16} /> Updating...</> : <span>Save Changes</span>}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}