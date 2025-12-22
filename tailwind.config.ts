import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",

    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        deepNavy: "#0A1A2F",      // Mapped from your 'deepNavy' class
        goldAccent: "#D4AF37",    // Mapped from your 'text-goldAccent'
        creamWhite: "#F4ECD8",    // Mapped from 'bg-creamWhite'
        mutedGrey: "#6A6A6A",     // Mapped from 'text-mutedGrey'
        white: "#FFFFFF",
      },
      fontFamily: {
        sans: ['var(--font-sans)'], // Inter
        serif: ['var(--font-serif)'], // Playfair Display
      },
      backgroundImage: {
        // You'll need to add an image to public/hero.jpg or use a URL here
        'hero-pattern': "url('https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?q=80&w=2070&auto=format&fit=crop')",
      },
      animation: {
        'fade-in-up': 'fadeInUp 0.8s ease-out forwards',
      },
      keyframes: {
        fadeInUp: {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
};
export default config;