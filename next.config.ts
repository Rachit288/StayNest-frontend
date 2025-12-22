import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      // You can add 'res.cloudinary.com' here later for your real data
    ],
  }
};

export default nextConfig;
