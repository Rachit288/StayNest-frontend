'use client';

import React, { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import api from '@/lib/axios';
import { useAuth } from '@/context/AuthContext';
import {
    X, ChevronLeft, Upload, Check,
    Gem, Waves, Building2, Trees, Castle, Mountain,
    Sun, Grape, ArrowUpRight, Box,
    Minus, Plus, Loader2, ArrowRight
} from 'lucide-react';
import toast from 'react-hot-toast';

// --- Configuration ---
const TOTAL_STEPS = 4;

const STEP_CONTENT = {
    1: {
        title: "Define the Sanctuary",
        desc: "Choose the category that best describes your property's architectural character.",
        img: "https://images.unsplash.com/photo-1600596542815-e328700336f4?auto=format&fit=crop&w=1200&q=80"
    },
    2: {
        title: "Set the Scene",
        desc: "Location determines the vibe. Help guests picture where they will wake up.",
        img: "https://images.unsplash.com/photo-1534237710431-e2fc698436d0?auto=format&fit=crop&w=1200&q=80"
    },
    3: {
        title: "Curate Details",
        desc: "Luxury lies in the details. What amenities elevate this stay above the rest?",
        img: "https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=1200&q=80"
    },
    4: {
        title: "Visual Proof",
        desc: "Imagery is our language. Show us the light, the texture, and the view.",
        img: "https://images.unsplash.com/photo-1513584685908-95c9e1262671?auto=format&fit=crop&w=1200&q=80"
    }
};

// Matched strictly to your Mongoose Schema Enum
const CATEGORIES = [
    { label: 'Architectural Gems', icon: Gem, value: 'Architectural Gems' },
    { label: 'Private Islands', icon: Waves, value: 'Private Islands' },
    { label: 'Urban Lofts', icon: Building2, value: 'Urban Lofts' },
    { label: 'Forest Retreats', icon: Trees, value: 'Forest Retreats' },
    { label: 'Historic Castles', icon: Castle, value: 'Historic Castles' },
    { label: 'Alpine Chalets', icon: Mountain, value: 'Alpine Chalets' },
    { label: 'Desert Oases', icon: Sun, value: 'Desert Oases' },
    { label: 'Vineyard Estates', icon: Grape, value: 'Vineyard Estates' },
    { label: 'Cliffside Havens', icon: ArrowUpRight, value: 'Cliffside Havens' },
    { label: 'Modern Glasshouses', icon: Box, value: 'Modern Glasshouses' },
];

const AMENITIES_LIST = [
    "Infinity Pool", "Private Chef", "Wine Cellar", "Helipad",
    "Home Theater", "Spa", "Gym", "Smart Home", "Ocean View", "Garden"
];

export default function CreateListingPage() {
    const router = useRouter();
    const { user, loading: authLoading } = useAuth();
    const pathname = usePathname();

    // --- State ---
    const [step, setStep] = useState(1);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);
    const [customAmenity, setCustomAmenity] = useState("");

    // Form Data (Aligned with Schema)
    const [formData, setFormData] = useState({
        title: '',
        category: 'Architectural Gems', // Default
        maxGuests: 2,
        address: '',
        city: '',
        state: '',
        country: '',
        description: '',
        price: 0,
        amenities: [] as string[]
    });

    // File Handling
    const [files, setFiles] = useState<File[]>([]);
    const [previews, setPreviews] = useState<string[]>([]);
    const [coverIndex, setCoverIndex] = useState(0);

    useEffect(() => {
        // Wait for auth loading to finish
        if (!authLoading) {
            if (!user) {
                toast.error("Please sign in to list your property.");
                router.push(`/login?from=${encodeURIComponent(pathname)}`);
            }
        }
    }, [user, authLoading, router]);

    if (authLoading) {
        return <div className="h-screen flex items-center justify-center bg-[#FAFAFA]"><Loader2 className="animate-spin text-deepNavy w-8 h-8" /></div>;
    }

    // If auth finished but no user, return null (useEffect will redirect)
    if (!user) return null;

    // --- Handlers ---

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleCounter = (delta: number) => {
        setFormData(prev => ({ ...prev, maxGuests: Math.max(1, prev.maxGuests + delta) }));
    };

    const handleAmenityToggle = (amenity: string) => {
        setFormData(prev => {
            const exists = prev.amenities.includes(amenity);
            return {
                ...prev,
                amenities: exists
                    ? prev.amenities.filter(a => a !== amenity)
                    : [...prev.amenities, amenity]
            };
        });
    };

    const handleAddCustomAmenity = (e?: React.FormEvent) => {
        if (e) e.preventDefault();

        const trimmed = customAmenity.trim();
        if (!trimmed) return;

        if (formData.amenities.includes(trimmed)) {
            toast.error("This amenity is already added.");
            return;
        }

        setFormData(prev => ({
            ...prev,
            amenities: [...prev.amenities, trimmed]
        }));
        setCustomAmenity("");
    }

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            const newFiles = Array.from(e.target.files);
            setFiles(prev => [...prev, ...newFiles]);
            const newPreviews = newFiles.map(file => URL.createObjectURL(file));
            setPreviews(prev => [...prev, ...newPreviews]);
        }
    };

    const removeFile = (index: number) => {
        setFiles(prev => prev.filter((_, i) => i !== index));
        setPreviews(prev => prev.filter((_, i) => i !== index));
        if (coverIndex === index) setCoverIndex(0);
        if (coverIndex > index) setCoverIndex(prev => prev - 1);
    };

    // --- Validation & Submission ---

    const validateStep = () => {
        switch (step) {
            case 2:
                if (!formData.title || !formData.address || !formData.city || !formData.country || !formData.description) {
                    toast.error("Please fill in all location details & description.");
                    return false;
                }
                return true;
            case 4:
                if (files.length < 3) {
                    toast.error("Please upload at least 3 photos.");
                    return false;
                }
                if (!formData.price || formData.price <= 0) {
                    toast.error("Please set a valid nightly rate.");
                    return false;
                }
                return true;
            default:
                return true;
        }
    };

    const handleNext = () => {
        if (validateStep()) {
            if (step === TOTAL_STEPS) {
                handleSubmit();
            } else {
                setStep(prev => prev + 1);
            }
        }
    };

    const handleSubmit = async () => {
        setIsSubmitting(true);
        const data = new FormData();

        // 1. Text Fields (Matches req.body.listing in controller)
        data.append('listing[title]', formData.title);

        // Category is an array in schema [String], but controller handles strings too.
        // We send it as a single value for now, or you can append multiple if you allow multi-select.
        data.append('listing[category]', formData.category);

        data.append('listing[maxGuests]', formData.maxGuests.toString());
        data.append('listing[description]', formData.description);
        data.append('listing[price]', formData.price.toString());
        data.append('listing[country]', formData.country);

        // Construct Location String for Geocoding Logic in Controller
        const locationString = `${formData.address}, ${formData.city}, ${formData.state}, ${formData.country}`;
        data.append('listing[location]', locationString);

        // Amenities
        formData.amenities.forEach(am => data.append('listing[amenities][]', am));

        // 2. Files
        if (files.length > 0) {
            // Cover Image
            data.append('listing[image]', files[coverIndex]);

            // Gallery (Rest of the files)
            files.forEach((file, index) => {
                if (index !== coverIndex) {
                    data.append('listing[gallery]', file);
                }
            });
        }

        try {
            await api.post('/listings', data, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            setIsSuccess(true);
        } catch (err: any) {
            console.error(err);
            toast.error(err.response?.data?.message || "Failed to create listing");
        } finally {
            setIsSubmitting(false);
        }
    };

    // --- Render ---

    if (isSuccess) {
        return (
            <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center font-sans text-deepNavy">
                <div className="text-center p-12 max-w-lg animate-fade-in-up">
                    <div className="w-24 h-24 bg-goldAccent text-deepNavy rounded-full flex items-center justify-center mx-auto mb-8 shadow-lg">
                        <Check size={48} />
                    </div>
                    <h1 className="font-serif text-4xl mb-4">Sanctuary Created</h1>
                    <p className="text-mutedGrey text-lg mb-8">
                        Your property &quot;{formData.title}&quot; has been successfully listed. It is now visible to travelers worldwide.
                    </p>
                    <div className="flex flex-col gap-4">
                        <button
                            onClick={() => router.push('/dashboard')}
                            className="bg-deepNavy text-white px-8 py-4 uppercase text-xs font-bold tracking-widest hover:bg-goldAccent hover:text-deepNavy transition-colors"
                        >
                            View in Dashboard
                        </button>
                        <button onClick={() => router.push('/')} className="text-xs font-bold uppercase tracking-widest text-mutedGrey hover:text-deepNavy">
                            Return Home
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    const activeContent = STEP_CONTENT[step as keyof typeof STEP_CONTENT];

    return (
        <div className="flex h-screen bg-[#FAFAFA] font-sans text-deepNavy overflow-hidden">

            {/* Sidebar */}
            <div className="hidden lg:block w-5/12 relative bg-deepNavy text-white">
                <div className="absolute inset-0 opacity-60">
                    <img
                        src={activeContent.img}
                        alt="Sidebar"
                        className="w-full h-full object-cover transition-all duration-700 ease-in-out"
                    />
                </div>
                <div className="absolute inset-0 bg-linear-to-t from-deepNavy via-deepNavy/20 to-deepNavy/30"></div>
                <div className="absolute bottom-0 left-0 p-12 w-full z-10">
                    <span className="text-goldAccent text-xs font-bold uppercase tracking-widest mb-2 block animate-fade-in-up">Step {step} of {TOTAL_STEPS}</span>
                    <h2 className="font-serif text-4xl leading-tight mb-4 animate-fade-in-up" key={`t-${step}`}>{activeContent.title}</h2>
                    <p className="text-gray-300 font-light text-lg animate-fade-in-up" key={`d-${step}`}>{activeContent.desc}</p>
                </div>
            </div>

            {/* Main Form */}
            <div className="w-full lg:w-7/12 flex flex-col h-full overflow-hidden">

                <header className="h-20 flex items-center justify-between px-6 lg:px-12 border-b border-gray-200 bg-white shrink-0">
                    <button onClick={() => router.push('/')} className="flex items-center gap-2 group">
                        <X className="w-5 h-5 text-mutedGrey group-hover:text-deepNavy transition-colors" />
                        <span className="text-xs font-bold uppercase tracking-widest text-mutedGrey group-hover:text-deepNavy hidden sm:block">Close</span>
                    </button>
                    <span className="font-serif text-xl font-bold tracking-wider text-deepNavy">ROAM<span className="text-goldAccent">.</span></span>
                    <button className="text-xs font-bold uppercase tracking-widest text-mutedGrey hover:text-deepNavy">Save Draft</button>
                </header>

                <div className="flex-1 overflow-y-auto">
                    <div className="max-w-2xl mx-auto px-6 py-12 lg:py-20">

                        {/* STEP 1: Category & Capacity */}
                        {step === 1 && (
                            <div className="animate-fade-in-up">
                                <h1 className="font-serif text-3xl md:text-4xl text-deepNavy mb-8">What describes your sanctuary?</h1>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-12">
                                    {CATEGORIES.map((cat) => (
                                        <div
                                            key={cat.value}
                                            onClick={() => setFormData({ ...formData, category: cat.value })}
                                            className={`p-4 border h-28 flex flex-col justify-between cursor-pointer transition-all shadow-sm hover:shadow-md ${formData.category === cat.value ? 'bg-[#FAFAFA] border-deepNavy' : 'bg-white border-gray-200 hover:border-gray-400'}`}
                                        >
                                            <cat.icon className={formData.category === cat.value ? 'text-goldAccent' : 'text-mutedGrey'} size={24} />
                                            <span className="font-serif text-lg leading-tight">{cat.label}</span>
                                        </div>
                                    ))}
                                </div>

                                <h3 className="font-bold text-xs uppercase tracking-widest text-mutedGrey mb-6">Capacity</h3>
                                <div className="flex justify-between items-center border-b border-gray-100 pb-6">
                                    <span className="font-serif text-xl">Max Guests</span>
                                    <div className="flex items-center gap-6">
                                        <button onClick={() => handleCounter(-1)} className="w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center hover:bg-deepNavy hover:text-white transition-all"><Minus size={14} /></button>
                                        <span className="font-serif text-xl w-4 text-center">{formData.maxGuests}</span>
                                        <button onClick={() => handleCounter(1)} className="w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center hover:bg-deepNavy hover:text-white transition-all"><Plus size={14} /></button>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* STEP 2: Location & Details */}
                        {step === 2 && (
                            <div className="animate-fade-in-up space-y-8">
                                <div>
                                    <h1 className="font-serif text-3xl md:text-4xl text-deepNavy mb-2">Listing Title</h1>
                                    <input
                                        name="title"
                                        value={formData.title}
                                        onChange={handleInputChange}
                                        placeholder="e.g. The Cliffside Sanctuary"
                                        className="w-full bg-transparent border-b border-gray-300 py-3 font-serif text-xl focus:outline-none focus:border-deepNavy transition-colors"
                                    />
                                </div>

                                <div>
                                    <h1 className="font-serif text-3xl md:text-4xl text-deepNavy mb-2">Location</h1>
                                    <p className="text-mutedGrey text-sm mb-6">We&apos;ll use this to pinpoint your property on the map.</p>
                                    <div className="space-y-6">
                                        <input name="address" value={formData.address} onChange={handleInputChange} placeholder="Street Address" className="w-full bg-transparent border-b border-gray-300 py-3 font-serif text-lg focus:outline-none focus:border-deepNavy transition-colors" />
                                        <div className="grid grid-cols-2 gap-6">
                                            <input name="city" value={formData.city} onChange={handleInputChange} placeholder="City / Region" className="w-full bg-transparent border-b border-gray-300 py-3 font-serif text-lg focus:outline-none focus:border-deepNavy transition-colors" />
                                            <input name="country" value={formData.country} onChange={handleInputChange} placeholder="Country" className="w-full bg-transparent border-b border-gray-300 py-3 font-serif text-lg focus:outline-none focus:border-deepNavy transition-colors" />
                                        </div>
                                        <input name="state" value={formData.state} onChange={handleInputChange} placeholder="State / Province" className="w-full bg-transparent border-b border-gray-300 py-3 font-serif text-lg focus:outline-none focus:border-deepNavy transition-colors" />
                                    </div>
                                </div>

                                <div>
                                    <h3 className="font-serif text-2xl text-deepNavy mb-4">The Narrative</h3>
                                    <textarea name="description" value={formData.description} onChange={handleInputChange} placeholder="Describe the experience of staying here..." className="w-full bg-white border border-gray-200 p-4 h-40 focus:outline-none focus:border-deepNavy focus:ring-1 focus:ring-deepNavy resize-none rounded-sm" />
                                </div>
                            </div>
                        )}

                        {/* STEP 3: Amenities */}
                        {step === 3 && (
                            <div className="animate-fade-in-up">
                                <h1 className="font-serif text-3xl md:text-4xl text-deepNavy mb-8">Curate the Experience</h1>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
                                    {AMENITIES_LIST.map((am) => (
                                        <label key={am} className={`flex items-center gap-4 p-4 border bg-white cursor-pointer transition-all ${formData.amenities.includes(am) ? 'border-deepNavy ring-1 ring-deepNavy/20' : 'border-gray-200 hover:border-goldAccent'}`}>
                                            <input type="checkbox" checked={formData.amenities.includes(am)} onChange={() => handleAmenityToggle(am)} className="accent-deepNavy w-5 h-5" />
                                            <span className="font-serif">{am}</span>
                                        </label>
                                    ))}
                                </div>
                                <div className="mb-8">
                                    <label className="text-xs font-bold uppercase tracking-widest text-deepNavy mb-2 block">Add Custom Amenities</label>
                                    <div className="flex gap-2">
                                        <input
                                            type="text"
                                            value={customAmenity}
                                            onChange={(e) => setCustomAmenity(e.target.value)}
                                            onKeyDown={(e) => e.key === 'Enter' && handleAddCustomAmenity(e)}
                                            placeholder="e.g. Private Beach Access, Butler Service..."
                                            className="flex-1 bg-transparent border-b border-gray-300 py-2 font-serif text-lg focus:outline-none focus:border-deepNavy transition-colors"
                                        />
                                        <button
                                            onClick={handleAddCustomAmenity}
                                            type="button"
                                            className="bg-gray-100 text-deepNavy px-6 py-2 text-xs font-bold uppercase tracking-widest hover:bg-deepNavy hover:text-white transition-colors"
                                        >
                                            Add
                                        </button>
                                    </div>
                                </div>
                                {/* Display Custom Added Amenities */}
                                <div className="flex flex-wrap gap-2 mb-8">
                                    {formData.amenities
                                        .filter(am => !AMENITIES_LIST.includes(am)) // Only show custom ones here
                                        .map((am) => (
                                            <span key={am} className="inline-flex items-center gap-2 bg-deepNavy text-white px-4 py-2 rounded-full text-sm font-serif">
                                                {am}
                                                <button onClick={() => handleAmenityToggle(am)} className="hover:text-goldAccent">
                                                    <X size={14} />
                                                </button>
                                            </span>
                                        ))}
                                </div>
                            </div>
                        )}

                        {/* STEP 4: Photos & Pricing */}
                        {step === 4 && (
                            <div className="animate-fade-in-up">
                                <h1 className="font-serif text-3xl md:text-4xl text-deepNavy mb-2">Visuals & Valuation</h1>
                                <p className="text-mutedGrey mb-8">Click a photo to set it as the cover image.</p>

                                <label className="block border-2 border-dashed border-gray-300 bg-white p-12 text-center hover:bg-gray-50 transition-colors cursor-pointer mb-8 group">
                                    <input type="file" className="hidden" multiple accept="image/*" onChange={handleFileSelect} />
                                    <div className="w-16 h-16 bg-[#FAFAFA] rounded-full flex items-center justify-center mx-auto mb-4 group-hover:bg-deepNavy group-hover:text-white transition-colors">
                                        <Upload size={24} />
                                    </div>
                                    <h3 className="font-serif text-xl text-deepNavy">Click to upload photos</h3>
                                    <p className="text-sm text-mutedGrey mt-2">Min resolution 2400x1600</p>
                                </label>

                                {previews.length > 0 && (
                                    <div className="grid grid-cols-3 gap-4 mb-12">
                                        {previews.map((src, idx) => (
                                            <div key={idx} onClick={() => setCoverIndex(idx)} className={`relative aspect-square cursor-pointer rounded-lg overflow-hidden border-2 transition-all group ${coverIndex === idx ? 'border-goldAccent ring-2 ring-goldAccent/30' : 'border-transparent hover:border-gray-300'}`}>
                                                <img src={src} className="w-full h-full object-cover" alt="Preview" />
                                                {coverIndex === idx && <div className="absolute top-2 left-2 bg-goldAccent text-deepNavy text-[10px] font-bold px-2 py-1 rounded uppercase tracking-widest shadow-sm">Cover</div>}
                                                <button onClick={(e) => { e.stopPropagation(); removeFile(idx); }} className="absolute top-2 right-2 bg-white/80 p-1 rounded-full text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"><X size={14} /></button>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                <div className="border-t border-gray-200 pt-8">
                                    <h3 className="font-serif text-2xl text-deepNavy mb-6">Nightly Rate</h3>
                                    <div className="flex items-center gap-4">
                                        <span className="text-4xl text-mutedGrey font-serif">$</span>
                                        <input type="number" name="price" value={formData.price || ''} onChange={handleInputChange} placeholder="0" className="w-full bg-transparent text-5xl font-serif text-deepNavy focus:outline-none placeholder-gray-200" />
                                    </div>
                                </div>
                            </div>
                        )}

                    </div>
                </div>

                {/* Footer */}
                <footer className="h-24 border-t border-gray-200 bg-white flex items-center justify-between px-6 lg:px-12 shrink-0">
                    <button onClick={() => setStep(prev => prev - 1)} disabled={step === 1} className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-deepNavy disabled:opacity-0 hover:text-goldAccent transition-colors">
                        <ChevronLeft size={16} /> Back
                    </button>
                    <div className="flex gap-2">
                        {[1, 2, 3, 4].map(i => <div key={i} className={`w-2 h-2 rounded-full transition-colors ${i <= step ? 'bg-deepNavy' : 'bg-gray-300'}`}></div>)}
                    </div>
                    <button onClick={handleNext} disabled={isSubmitting} className="bg-deepNavy text-white px-8 py-4 uppercase text-xs font-bold tracking-widest hover:bg-opacity-90 transition-all shadow-lg flex items-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed">
                        {isSubmitting ? <><Loader2 className="animate-spin" size={16} /> Processing...</> : step === TOTAL_STEPS ? <>Submit Application <Check size={16} /></> : <>Next Step <ArrowRight size={16} /></>}
                    </button>
                </footer>

            </div>
        </div>

    );
}