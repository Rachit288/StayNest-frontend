'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import api from '@/lib/axios';
import { useAuth } from '@/context/AuthContext';
import { ArrowLeft, Loader2, Eye, EyeOff } from 'lucide-react';

export default function LoginPage() {
    const router = useRouter();
    const { login } = useAuth(); // Get the global login function

    const [formData, setFormData] = useState({
        username: '',
        password: ''
    });
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    // Handle Input Changes
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    // Handle Submit
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError('');

        try {
            // 1. Call Backend Login Route
            // Passport.js usually expects "username" and "password"
            const { data } = await api.post('/users/login', formData);

            // 2. Update Global Auth State
            // The backend should return the user object upon success
            if (data) {
                login(data); // This updates the Navbar immediately
                router.push('/'); // Redirect to Home
            }
        } catch (err: any) {
            console.error(err);
            // specific error message or generic fallback
            setError(err.response?.data?.message || 'Invalid username or password.');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen grid grid-cols-1 md:grid-cols-2">

            {/* LEFT SIDE: Image / Brand Philosophy (Hidden on mobile) */}
            <div className="hidden md:block relative bg-deepNavy">
                <div className="absolute inset-0 bg-deepNavy/20 z-10"></div>
                {/* Editorial Image */}
                <img
                    src="https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?q=80&w=1000&auto=format&fit=crop"
                    alt="Luxury Interior"
                    className="absolute inset-0 w-full h-full object-cover opacity-80"
                />

                <div className="relative z-20 h-full flex flex-col justify-between p-12 text-white">
                    <Link href="/" className="flex items-center gap-2 group">
                        <div className="w-8 h-8 rounded-full border border-white/30 flex items-center justify-center group-hover:bg-white group-hover:text-deepNavy transition-all">
                            <ArrowLeft className="w-4 h-4" />
                        </div>
                        <span className="text-xs font-bold uppercase tracking-widest opacity-80 group-hover:opacity-100 transition-opacity">Back to Home</span>
                    </Link>

                    <div>
                        <span className="text-goldAccent font-serif italic text-xl mb-2 block">Welcome back</span>
                        <h1 className="font-serif text-5xl leading-tight">
                            Your sanctuary <br /> awaits you.
                        </h1>
                    </div>

                    <div className="text-xs text-white/50 uppercase tracking-widest">
                        © 2025 StayNest Inc.
                    </div>
                </div>
            </div>

            {/* RIGHT SIDE: The Form */}
            <div className="bg-creamWhite flex flex-col justify-center items-center p-8 md:p-12 relative">

                {/* Mobile "Back" button */}
                <div className="absolute top-8 left-8 md:hidden">
                    <Link href="/" className="text-deepNavy hover:text-goldAccent transition-colors">
                        <ArrowLeft className="w-6 h-6" />
                    </Link>
                </div>

                <div className="w-full max-w-md">
                    <div className="mb-10 text-center md:text-left">
                        <h2 className="font-serif text-4xl text-deepNavy mb-3">Sign In</h2>
                        <p className="text-mutedGrey">Enter your details to access your account.</p>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-6">

                        {/* Error Message */}
                        {error && (
                            <div className="bg-red-50 text-red-600 text-sm p-4 rounded-sm border-l-2 border-red-600">
                                {error}
                            </div>
                        )}

                        {/* Username Field */}
                        <div>
                            <label className="block text-xs font-bold text-deepNavy uppercase tracking-widest mb-2">Username</label>
                            <input
                                type="text"
                                name="username"
                                value={formData.username}
                                onChange={handleChange}
                                required
                                className="w-full bg-white border border-gray-200 text-deepNavy px-4 py-3 focus:outline-none focus:border-goldAccent focus:ring-1 focus:ring-goldAccent transition-all placeholder-gray-300"
                                placeholder="Enter your username"
                            />
                        </div>

                        {/* Password Field */}
                        <div>
                            <div className="flex justify-between items-center mb-2">
                                <label className="block text-xs font-bold text-deepNavy uppercase tracking-widest">Password</label>
                            </div>

                            <div className="relative"> {/* Added relative container */}
                                <input
                                    type={showPassword ? "text" : "password"} // Dynamic Type
                                    name="password"
                                    value={formData.password}
                                    onChange={handleChange}
                                    required
                                    className="w-full bg-white border border-gray-200 text-deepNavy px-4 py-3 pr-12 focus:outline-none focus:border-goldAccent focus:ring-1 focus:ring-goldAccent transition-all placeholder-gray-300"
                                    placeholder="••••••••"
                                />

                                {/* Toggle Button */}
                                <button
                                    type="button" // Important: prevents form submission
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-deepNavy transition-colors"
                                >
                                    {showPassword ? (
                                        <EyeOff size={20} />
                                    ) : (
                                        <Eye size={20} />
                                    )}
                                </button>
                            </div>
                        </div>

                        {/* Submit Button */}
                        <button
                            type="submit"
                            disabled={isLoading}
                            className="w-full bg-deepNavy text-white py-4 uppercase text-xs font-bold tracking-widest hover:bg-goldAccent hover:text-deepNavy transition-all disabled:opacity-70 disabled:cursor-not-allowed flex justify-center items-center gap-2"
                        >
                            {isLoading ? (
                                <>
                                    <Loader2 className="w-4 h-4 animate-spin" /> Signing In...
                                </>
                            ) : (
                                "Sign In"
                            )}
                        </button>
                    </form>

                    {/* Footer / Switch to Signup */}
                    <div className="mt-8 text-center md:text-left">
                        <p className="text-mutedGrey text-sm">
                            Don&apos;t have an account?{' '}
                            <Link href="/signup" className="text-deepNavy font-bold hover:text-goldAccent transition-colors underline decoration-goldAccent/30 underline-offset-4">
                                Join StayNest
                            </Link>
                        </p>
                    </div>

                </div>
            </div>
        </div>
    );
}