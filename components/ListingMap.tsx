'use client';

import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { useEffect } from 'react';

interface ListingMapProps {
    coordinates: [number, number]; // [lng, lat]
    title: string;
}

// Keeps map centered if coordinates change
function ChangeView({ center }: { center: [number, number] }) {
    const map = useMap();

    useEffect(() => {
        map.setView(center, 12);
    }, [center, map]);

    return null;
}

// Gold luxury marker (equivalent to your divIcon)
const goldPinIcon = L.divIcon({
    className: 'gold-pin-icon',
    html: `
    <svg
      width="40"
      height="40"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style="filter: drop-shadow(0 4px 6px rgba(0,0,0,0.35));"
    >
      <path
        d="M12 2C7.58 2 4 5.58 4 10c0 5.25 8 12 8 12s8-6.75 8-12c0-4.42-3.58-8-8-8z"
        fill="#D4AF37"
        stroke="#0A1A2F"
        stroke-width="1.5"
      />
      <circle
        cx="12"
        cy="10"
        r="3"
        fill="#0A1A2F"
      />
    </svg>
  `,
    iconSize: [40, 40],
    iconAnchor: [20, 40], // tip of the pin
    popupAnchor: [0, -36],
});

export default function ListingMap({ coordinates, title }: ListingMapProps) {
    // Convert GeoJSON → Leaflet format
    const position: [number, number] = [coordinates[1], coordinates[0]];

    return (
        <div className="h-full w-full rounded-sm overflow-hidden border border-goldAccent/20">
            <MapContainer
                center={position}
                zoom={12}
                scrollWheelZoom={false}
                className="h-full w-full"
            >
                {/* MapTiler Streets v2 */}
                <TileLayer
                    url={`https://api.maptiler.com/maps/streets-v2/{z}/{x}/{y}.png?key=${process.env.NEXT_PUBLIC_MAPTILER_KEY}`}
                    attribution='<a href="https://www.maptiler.com/copyright/" target="_blank">&copy; MapTiler</a> <a href="https://www.openstreetmap.org/copyright" target="_blank">&copy; OpenStreetMap contributors</a>'
                    maxZoom={19}
                />

                <ChangeView center={position} />

                <Marker position={position} icon={goldPinIcon}>
                    <Popup>
                        <span
                            style={{
                                fontFamily: 'Plus Jakarta Sans',
                                fontWeight: 'bold',
                                color: '#0A1A2F',
                            }}
                        >
                            {title}
                        </span>
                    </Popup>
                </Marker>
            </MapContainer>
        </div>
    );
}
