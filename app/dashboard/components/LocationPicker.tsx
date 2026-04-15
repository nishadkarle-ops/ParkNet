'use client';

import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin, Search, Navigation } from 'lucide-react';

// Fix for default marker icons in Leaflet with Next.js
const DefaultIcon = L.icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41]
});
L.Marker.prototype.options.icon = DefaultIcon;

interface LocationPickerProps {
  onLocationSelect: (lat: number, lng: number, address: string) => void;
  initialLat?: number;
  initialLng?: number;
}

// Sub-component to handle map clicks
function LocationMarker({ onSelect, position, setPosition }: { 
  onSelect: (lat: number, lng: number) => void, 
  position: [number, number] | null,
  setPosition: (pos: [number, number]) => void
}) {
  useMapEvents({
    click(e) {
      const { lat, lng } = e.latlng;
      setPosition([lat, lng]);
      onSelect(lat, lng);
    },
  });

  return position === null ? null : (
    <Marker position={position} />
  );
}

// Component to fly to a location
function ChangeView({ center }: { center: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.flyTo(center, 15);
  }, [center, map]);
  return null;
}

export default function LocationPicker({ onLocationSelect, initialLat, initialLng }: LocationPickerProps) {
  const [position, setPosition] = useState<[number, number] | null>(
    initialLat && initialLng ? [initialLat, initialLng] : null
  );
  const [isLocating, setIsLocating] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);

  // default center (India center or Pune)
  const defaultCenter: [number, number] = [18.5204, 73.8567];

  const reverseGeocode = async (lat: number, lng: number) => {
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`);
      const data = await res.json();
      if (data && data.display_name) {
        onLocationSelect(lat, lng, data.display_name);
      }
    } catch (error) {
      console.error('Geocoding error:', error);
      onLocationSelect(lat, lng, `${lat.toFixed(6)}, ${lng.toFixed(6)}`);
    }
  };

  const handleManualSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    
    setIsSearching(true);
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}&limit=1`);
      const data = await res.json();
      if (data && data[0]) {
        const { lat, lon } = data[0];
        const newPos: [number, number] = [parseFloat(lat), parseFloat(lon)];
        setPosition(newPos);
        reverseGeocode(newPos[0], newPos[1]);
      }
    } catch (err) {
      console.error('Search error:', err);
    } finally {
      setIsSearching(false);
    }
  };

  const handleUseMyLocation = () => {
    setIsLocating(true);
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser");
      setIsLocating(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        const newPos: [number, number] = [latitude, longitude];
        setPosition(newPos);
        reverseGeocode(latitude, longitude);
        setIsLocating(false);
      },
      () => {
        alert("Unable to retrieve your location");
        setIsLocating(false);
      }
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search for a place or street..."
            className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
            onKeyDown={(e) => e.key === 'Enter' && handleManualSearch(e)}
          />
          <Search className="absolute left-3 top-2.5 text-slate-400" size={16} />
        </div>
        <button
          type="button"
          onClick={handleManualSearch}
          disabled={isSearching}
          className="px-4 py-2 bg-slate-900 text-white rounded-xl text-sm font-bold hover:bg-slate-800 transition-colors disabled:opacity-50"
        >
          {isSearching ? '...' : 'Search'}
        </button>
        <button
          type="button"
          onClick={handleUseMyLocation}
          disabled={isLocating}
          className="p-2 bg-indigo-50 text-indigo-600 rounded-xl hover:bg-indigo-100 transition-colors border border-indigo-100 flex items-center justify-center min-w-[40px]"
          title="Use my current location"
        >
          <Navigation size={18} className={isLocating ? 'animate-pulse' : ''} />
        </button>
      </div>

      <div className="relative h-64 rounded-2xl overflow-hidden border border-slate-200 shadow-inner z-0">
        <MapContainer 
          center={position || defaultCenter} 
          zoom={13} 
          style={{ height: '100%', width: '100%' }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <LocationMarker 
            onSelect={(lat, lng) => reverseGeocode(lat, lng)} 
            position={position}
            setPosition={setPosition}
          />
          {position && <ChangeView center={position} />}
        </MapContainer>
        <div className="absolute top-2 right-2 z-[400] bg-white/90 backdrop-blur-sm px-3 py-1.5 rounded-lg border border-slate-200 pointer-events-none flex items-center gap-2">
          <MapPin size={12} className="text-indigo-600" />
          <span className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">
            {position ? `${position[0].toFixed(4)}, ${position[1].toFixed(4)}` : 'Click to pin location'}
          </span>
        </div>
      </div>
      
      <p className="text-[10px] text-slate-400 font-medium">
        <span className="font-bold text-slate-500 underline">Tip:</span> You can search for a location above or click directly on the map to drop a pin.
      </p>
    </div>
  );
}
