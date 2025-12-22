'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import api from '@/lib/axios';
import { useAuth } from '@/context/AuthContext';
import { ArrowLeft, Loader2, Eye, EyeOff } from 'lucide-react';
import { toast } from 'react-hot-toast';

export default function SignupPage() {
    const router = useRouter();
    const { login } = useAuth();

    const [formData, setFormData] = useState({
        username: '',
        email: '',
        password: ''
    });

    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError('');

        try {
            const { data } = await api.post('/users/signup', formData);

            if (data) {
                login(data);
                router.push('/');
            }
        } catch (err: any) {
            console.error(err);
            setError(err.response?.data?.message || 'Something went wrong. Please try again.');
            toast.error("Registration failed.");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen grid grid-cols-1 md:grid-cols-2">

            {/* --- LEFT SIDE: Signup Form (Moved first in DOM) --- */}
            <div className="bg-creamWhite flex flex-col justify-center items-center p-8 md:p-12 relative order-last md:order-first">

                {/* Mobile "Back" button shown only on small screens */}
                <div className="absolute top-8 left-8 md:hidden">
                    <Link href="/" className="text-deepNavy hover:text-goldAccent transition-colors">
                        <ArrowLeft className="w-6 h-6" />
                    </Link>
                </div>

                <div className="w-full max-w-md">
                    <div className="mb-10 text-center md:text-left">
                        <h2 className="font-serif text-4xl text-deepNavy mb-3">Join StayNest</h2>
                        <p className="text-mutedGrey">Create an account to unlock personalized recommendations and exclusive stays.</p>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-5">

                        {error && (
                            <div className="bg-red-50 text-red-600 text-sm p-4 rounded-sm border-l-2 border-red-600">
                                {error}
                            </div>
                        )}

                        {/* Username */}
                        <div>
                            <label className="block text-xs font-bold text-deepNavy uppercase tracking-widest mb-2">Username</label>
                            <input
                                type="text"
                                name="username"
                                value={formData.username}
                                onChange={handleChange}
                                required
                                className="w-full bg-white border border-gray-200 text-deepNavy px-4 py-3 focus:outline-none focus:border-goldAccent focus:ring-1 focus:ring-goldAccent transition-all placeholder-gray-300"
                                placeholder="Choose a unique username"
                            />
                        </div>

                        {/* Email */}
                        <div>
                            <label className="block text-xs font-bold text-deepNavy uppercase tracking-widest mb-2">Email Address</label>
                            <input
                                type="email"
                                name="email"
                                value={formData.email}
                                onChange={handleChange}
                                required
                                className="w-full bg-white border border-gray-200 text-deepNavy px-4 py-3 focus:outline-none focus:border-goldAccent focus:ring-1 focus:ring-goldAccent transition-all placeholder-gray-300"
                                placeholder="you@example.com"
                            />
                        </div>

                        {/* Password with Eye Toggle */}
                        <div>
                            <label className="block text-xs font-bold text-deepNavy uppercase tracking-widest mb-2">Password</label>
                            <div className="relative">
                                <input
                                    type={showPassword ? "text" : "password"}
                                    name="password"
                                    value={formData.password}
                                    onChange={handleChange}
                                    required
                                    className="w-full bg-white border border-gray-200 text-deepNavy px-4 py-3 pr-12 focus:outline-none focus:border-goldAccent focus:ring-1 focus:ring-goldAccent transition-all placeholder-gray-300"
                                    placeholder="Create a strong password"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-deepNavy transition-colors"
                                >
                                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                </button>
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={isLoading}
                            className="w-full bg-deepNavy text-white py-4 uppercase text-xs font-bold tracking-widest hover:bg-goldAccent hover:text-deepNavy transition-all disabled:opacity-70 disabled:cursor-not-allowed flex justify-center items-center gap-2 mt-4 shadow-xl shadow-deepNavy/10"
                        >
                            {isLoading ? (
                                <>
                                    <Loader2 className="w-4 h-4 animate-spin" /> Creating Account...
                                </>
                            ) : (
                                "Create Account"
                            )}
                        </button>
                    </form>

                    <div className="mt-8 text-center md:text-left">
                        <p className="text-mutedGrey text-sm">
                            Already have an account?{' '}
                            <Link href="/login" className="text-deepNavy font-bold hover:text-goldAccent transition-colors underline decoration-goldAccent/30 underline-offset-4">
                                Sign In
                            </Link>
                        </p>
                    </div>
                </div>
            </div>

            {/* --- RIGHT SIDE: Editorial Image (Moved last in DOM) --- */}
            <div className="hidden md:block relative bg-deepNavy order-first md:order-last">
                <div className="absolute inset-0 bg-deepNavy/20 z-10"></div>
                <img
                    src="https://images.unsplash.com/photo-1600585154340-be6161a56a0c?q=80&w=1000&auto=format&fit=crop"
                    alt="Luxury Architecture"
                    className="absolute inset-0 w-full h-full object-cover opacity-70"
                />

                <div className="relative z-20 h-full flex flex-col justify-between p-12 text-white">
                    {/* Desktop Back Link - aligned right now */}
                    <div className="flex justify-end">
                        <Link href="/" className="flex items-center gap-2 group flex-row-reverse">
                            <div className="w-8 h-8 rounded-full border border-white/30 flex items-center justify-center group-hover:bg-white group-hover:text-deepNavy transition-all">
                                <ArrowLeft className="w-4 h-4 rotate-180" /> {/* Rotated arrow for visual cue */}
                            </div>
                            <span className="text-xs font-bold uppercase tracking-widest opacity-80 group-hover:opacity-100 transition-opacity">Back to Home</span>
                        </Link>
                    </div>

                    <div className="text-right">
                        <span className="text-goldAccent font-serif italic text-xl mb-2 block">Begin your journey</span>
                        <h1 className="font-serif text-5xl leading-tight">
                            Artfully curated <br /> stays for you.
                        </h1>
                    </div>

                    <div className="text-xs text-white/50 uppercase tracking-widest text-right">
                        STAYNEST ARCHIVE / 2025
                    </div>
                </div>
            </div>
        </div>
    );
}