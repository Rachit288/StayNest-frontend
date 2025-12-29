'use client';

import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { ArrowRight } from 'lucide-react';
import Link from 'next/link';

// Custom Marker Icon to match your theme
const createCustomIcon = (price: number) => {
  return L.divIcon({
    className: 'custom-marker',
    html: `<div class="price-pill group">
      <span class="pill-text">₹${price.toLocaleString()}</span>    
    </div>`,
    iconSize: [60, 40],
    iconAnchor: [30, 15],
    popupAnchor: [0, -20]
  });
};

// Helper to fly to new results
function MapUpdater({ center }: { center: [number, number] | null }) {
  const map = useMap();
  useEffect(() => {
    if (center && !isNaN(center[0]) && !isNaN(center[1])) {
      map.flyTo(center, 13, { duration: 1.5 });
    }
  }, [center, map]);
  return null;
}

interface SearchResultsMapProps {
  results: any[];
  center: [number, number] | null;
}

export default function SearchResultsMap({ results, center }: SearchResultsMapProps) {
  // Default to a generic center (e.g., India) if no results
  const isValidCenter = center && !isNaN(center[0]) && !isNaN(center[1]);
  const defaultCenter: [number, number] = isValidCenter ? center : [20.5937, 78.9629];
  const zoom = isValidCenter ? 13 : 5;
  return (
    <>
      {/* Global Styles for Marker Interaction */}
      <style jsx global>{`
        .price-pill {
          background-color: white;
          border: 1px solid rgba(0,0,0,0.1);
          border-radius: 9999px; /* Pill shape */
          padding: 6px 12px;
          font-weight: 700;
          font-size: 14px;
          color: #0A1A2F;
          box-shadow: 0 4px 12px rgba(0,0,0,0.15);
          white-space: nowrap;
          transition: all 0.2s ease-in-out;
          display: inline-block;
          cursor: pointer;
          position: relative;
        }
        
        /* Hover Effect: Scale up and change color */
        .leaflet-marker-icon:hover .price-pill {
          background-color: #0A1A2F;
          color: white;
          transform: scale(1.1);
          z-index: 1000 !important;
          border-color: #0A1A2F;
        }

        /* Popup Styling */
        .leaflet-popup-content-wrapper {
          border-radius: 12px;
          padding: 0;
          overflow: hidden;
          box-shadow: 0 10px 25px rgba(0,0,0,0.15);
        }
        .leaflet-popup-content {
          margin: 0;
          width: 240px !important;
        }
      `}</style>

      <MapContainer center={defaultCenter} zoom={zoom} scrollWheelZoom={false} className="h-full w-full bg-gray-100">
        <TileLayer
          url={`https://api.maptiler.com/maps/streets-v2/{z}/{x}/{y}.png?key=${process.env.NEXT_PUBLIC_MAPTILER_KEY}`}
          attribution='&copy; MapTiler'
        />
        <MapUpdater center={center} />

        {results.map((item) => {
          if (!item.geometry?.coordinates) return null;
          // Mongo is [lng, lat], Leaflet is [lat, lng]
          const position: [number, number] = [item.geometry.coordinates[1], item.geometry.coordinates[0]];

          return (
            <Marker key={item._id} position={position} icon={createCustomIcon(item.price)}>
              <Popup className="roam-popup" closeButton={false}>
                <div className="w-full">
                  <div className="relative h-32 w-full">
                    <img
                      src={item.image.url}
                      className="w-full h-full object-cover"
                      alt={item.title}
                    />
                  </div>
                  <div className="p-4">
                    <h3 className="font-serif text-deepNavy font-bold text-sm mb-1 leading-tight line-clamp-1">{item.title}</h3>
                    <p className="text-xs text-mutedGrey mb-3 line-clamp-1">{item.location}</p>
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-deepNavy text-sm">₹{item.price.toLocaleString()}</span>
                      <Link href={`/listings/${item._id}`} className="text-[10px] font-bold text-white bg-deepNavy px-3 py-1.5 rounded-full flex items-center gap-1 uppercase tracking-widest hover:bg-goldAccent hover:text-deepNavy transition-colors">
                        View <ArrowRight size={8} />
                      </Link>
                    </div>
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </>
  );
}