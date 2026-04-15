'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { addParkingLot } from '@/app/actions/parking';
import { ArrowLeft, Save, MapPin, Car, Bike, Sparkles, IndianRupee, ExternalLink, Globe } from 'lucide-react';
import Link from 'next/link';
import dynamic from 'next/dynamic';

const LocationPicker = dynamic(() => import('../components/LocationPicker'), { 
  ssr: false,
  loading: () => <div className="h-64 bg-slate-100 rounded-2xl animate-pulse border border-slate-200 flex items-center justify-center text-slate-400 text-sm font-medium">Loading Map...</div>
});

export default function AddParkingPage() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    name: '',
    location: '',
    parkingArea: '',
    carSlots: 20,
    bikeSlots: 10,
    carRate: 20,
    bikeRate: 10,
    latitude: 0,
    longitude: 0
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError('');

    try {
      const result = await addParkingLot(formData);
      if (result.success) {
        // Refresh first to revalidate data, then navigate
        router.refresh();
        setTimeout(() => router.push('/dashboard'), 100);
      } else {
        setError(result.error || 'Failed to add parking lot');
      }
    } catch (err) {
      setError('An unexpected error occurred');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto py-8 px-4">
      {/* Header */}
      <div className="mb-8">
        <Link 
          href="/dashboard" 
          className="inline-flex items-center gap-2 text-slate-500 hover:text-slate-900 mb-6 transition-colors group"
        >
          <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
          <span className="font-semibold">Back to Dashboard</span>
        </Link>
        <div className="flex items-center gap-4 mb-3">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/30">
            <Sparkles className="text-white" size={24} />
          </div>
          <div>
            <h1 className="text-3xl font-black text-slate-900 tracking-tight">Add New Parking Lot</h1>
            <p className="text-sm text-slate-500 font-medium mt-1">Register a new location to your parking network</p>
          </div>
        </div>
      </div>

      {/* Form Card */}
      <div className="relative overflow-hidden rounded-2xl bg-white/40 backdrop-blur-xl border border-white/20 shadow-lg shadow-slate-900/5">
        {/* Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 via-transparent to-purple-500/5 pointer-events-none" />
        
        <form onSubmit={handleSubmit} className="relative p-8 space-y-6">
          {error && (
            <div className="bg-rose-50 border border-rose-200 text-rose-700 p-4 rounded-xl text-sm font-medium">
              {error}
            </div>
          )}

          <div className="space-y-6">
            {/* Parking Name */}
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">
                Parking Name
              </label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={e => setFormData({...formData, name: e.target.value})}
                placeholder="e.g. Central Mall Parking"
                className="w-full px-4 py-3.5 rounded-xl border border-slate-200 bg-white/60 backdrop-blur-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all outline-none font-medium text-slate-900 placeholder:text-slate-400"
              />
            </div>

            {/* Location Picker (Map) */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <label className="block text-sm font-bold text-slate-700">
                  Select Location on Map
                </label>
                <div className="flex items-center gap-2">
                  <Globe size={14} className="text-indigo-500 animate-pulse" />
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Live GPS Enabled</span>
                </div>
              </div>
              
              <LocationPicker 
                onLocationSelect={(lat, lng, address) => {
                  setFormData(prev => ({
                    ...prev,
                    latitude: lat,
                    longitude: lng,
                    location: address
                  }));
                }} 
              />

              {/* Read-only Address Field (Populated by Map) */}
              <div>
                <label className="block text-[10px] font-bold text-indigo-500 uppercase tracking-widest mb-1.5 ml-1">
                  Verified Address
                </label>
                <div className="relative">
                  <MapPin className="absolute left-4 top-4 text-indigo-500" size={18} />
                  <textarea
                    readOnly
                    required
                    value={formData.location}
                    placeholder="Pin a location on the map to see the address here..."
                    className="w-full pl-12 pr-4 py-3.5 rounded-xl border border-indigo-100 bg-indigo-50/30 font-medium text-slate-900 placeholder:text-slate-400 text-sm min-h-[80px] focus:ring-0 outline-none resize-none"
                  />
                </div>
              </div>
            </div>

            {/* Parking Area */}
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">
                Parking Area / Zone
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={formData.parkingArea}
                  onChange={e => setFormData({...formData, parkingArea: e.target.value})}
                  placeholder="e.g. Basement 1, Block A"
                  className="w-full px-4 py-3.5 rounded-xl border border-slate-200 bg-white/60 backdrop-blur-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all outline-none font-medium text-slate-900 placeholder:text-slate-400"
                />
              </div>
            </div>

            {/* Car Capacity & Rate */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-slate-50/50 p-6 rounded-2xl border border-slate-100">
              <div className="md:col-span-2 flex items-center gap-2 mb-2">
                <Car className="text-indigo-500" size={20} />
                <h3 className="text-lg font-black text-slate-800">Car Parking Settings</h3>
              </div>
              
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">
                  Car Capacity
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  value={formData.carSlots}
                  onChange={e => setFormData({...formData, carSlots: parseInt(e.target.value) || 0})}
                  className="w-full px-4 py-3.5 rounded-xl border border-slate-200 bg-white focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all outline-none font-bold text-slate-900 tabular-nums"
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">
                  Car Hourly Rate
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-3.5 text-slate-400 font-bold">₹</span>
                  <input
                    type="number"
                    required
                    min="0"
                    step="0.5"
                    value={formData.carRate}
                    onChange={e => setFormData({...formData, carRate: parseFloat(e.target.value) || 0})}
                    className="w-full pl-10 pr-4 py-3.5 rounded-xl border border-slate-200 bg-white focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all outline-none font-bold text-slate-900 tabular-nums"
                  />
                </div>
              </div>
            </div>

            {/* Bike Capacity & Rate */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-slate-50/50 p-6 rounded-2xl border border-slate-100">
              <div className="md:col-span-2 flex items-center gap-2 mb-2">
                <Bike className="text-purple-500" size={20} />
                <h3 className="text-lg font-black text-slate-800">Bike Parking Settings</h3>
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">
                  Bike Capacity
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  value={formData.bikeSlots}
                  onChange={e => setFormData({...formData, bikeSlots: parseInt(e.target.value) || 0})}
                  className="w-full px-4 py-3.5 rounded-xl border border-slate-200 bg-white focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all outline-none font-bold text-slate-900 tabular-nums"
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">
                  Bike Hourly Rate
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-3.5 text-slate-400 font-bold">₹</span>
                  <input
                    type="number"
                    required
                    min="0"
                    step="0.5"
                    value={formData.bikeRate}
                    onChange={e => setFormData({...formData, bikeRate: parseFloat(e.target.value) || 0})}
                    className="w-full pl-10 pr-4 py-3.5 rounded-xl border border-slate-200 bg-white focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all outline-none font-bold text-slate-900 tabular-nums"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="pt-6 border-t border-slate-200/50 flex items-center justify-end gap-4">
            <Link 
              href="/dashboard"
              className="px-6 py-3 rounded-xl text-slate-600 hover:bg-slate-100 font-bold transition-all"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-3 bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white rounded-xl font-bold flex items-center gap-2 shadow-lg shadow-indigo-500/30 hover:shadow-xl hover:shadow-indigo-500/40 transition-all duration-200 disabled:opacity-70 disabled:cursor-not-allowed hover:-translate-y-0.5"
            >
              {isSubmitting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Creating...</span>
                </>
              ) : (
                <>
                  <Save size={18} />
                  <span>Create Parking Lot</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
