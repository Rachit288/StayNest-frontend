import type { Metadata } from 'next';
import { Inter, Playfair_Display } from 'next/font/google';
import './globals.css';
import 'leaflet/dist/leaflet.css';
import Navbar from '@/components/navbar/Navbar';
import { AuthProvider } from '@/context/AuthContext';
import { Toaster } from 'react-hot-toast';
import { SocketProvider } from '@/context/SocketContext';

const inter = Inter({ subsets: ['latin'], variable: '--font-sans' });
const playfair = Playfair_Display({ subsets: ['latin'], variable: '--font-serif' });

export const metadata: Metadata = {
  title: 'StayNest | Luxury Rentals',
  description: 'Curating the Unforgettable.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={`${inter.variable} ${playfair.variable} font-sans bg-creamWhite text-deepNavy`}>
        <AuthProvider>
          <SocketProvider>
            <Navbar />
            {children}
            <Toaster
              position="top-center"
              toastOptions={{
                style: {
                  background: '#0A1A2F', // Deep Navy
                  color: '#F4ECD8', // Cream
                  border: '1px solid #D4AF37', // Gold Border
                },
              }}
            />
          </SocketProvider>
        </AuthProvider>
      </body>
    </html>
  );
}