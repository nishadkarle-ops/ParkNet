'use client';

import React, { useState, useEffect, use } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { fetchParkingById } from '@/services/parkingApi';
import { historyService } from '@/services/historyService';
import TrendIndicator from '@/components/TrendIndicator';
import { ParkingData } from '@/services/parkingApi';

interface ParkingDetailProps {
  params: Promise<{ id: string }>;
}

export default function ParkingDetail({ params }: ParkingDetailProps) {
  const { id } = use(params);
  const [parking, setParking] = useState<ParkingData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadParkingDetails = async () => {
    try {
      const result = await fetchParkingById(id);
      if (result.success && result.data) {
        setParking(result.data);
        setError(null);
        historyService.addRecord(id, result.data.availableSlots);
      } else {
        setError(result.error || 'Unknown error');
      }
    } catch (err) {
      setError('Failed to load parking details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadParkingDetails();
    const intervalId = setInterval(loadParkingDetails, 10000);
    return () => clearInterval(intervalId);
  }, [id]);

  if (loading && !parking) {
    return (
      <div className="min-h-screen bg-white flex flex-col justify-center items-center gap-4">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-600"></div>
        <p className="text-slate-400 font-black uppercase tracking-widest text-xs">Loading Live Data...</p>
      </div>
    );
  }

  if (error && !parking) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center p-6 text-center">
        <div className="w-20 h-20 bg-rose-50 rounded-3xl flex items-center justify-center mb-6 text-rose-500">
           <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
           </svg>
        </div>
        <h2 className="text-2xl font-black text-slate-900 mb-2">Something Went Wrong</h2>
        <p className="text-slate-500 mb-8 max-w-sm">{error}</p>
        <Link href="/explore" className="px-8 py-3 bg-blue-600 text-white font-black rounded-2xl hover:bg-blue-700 transition-all shadow-lg shadow-blue-100">
          Return to Explore
        </Link>
      </div>
    );
  }

  if (!parking) return null;

  const trendData = historyService.calculateTrend(id);
  const isOpen = parking.availableSlots > 0;
  const occupancyPercentage = ((parking.totalSlots - parking.availableSlots) / parking.totalSlots) * 100;

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      {/* Navigation */}
      <nav className="bg-white/80 backdrop-blur-xl border-b border-slate-100 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <Link href="/explore" className="group flex items-center gap-2 text-slate-400 hover:text-blue-600 font-black uppercase tracking-widest text-[10px] transition-colors">
            <div className="w-8 h-8 bg-slate-50 rounded-xl flex items-center justify-center group-hover:bg-blue-50 transition-colors">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M15 19l-7-7 7-7" />
              </svg>
            </div>
            Back
          </Link>
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-blue-600 rounded-lg flex items-center justify-center text-white font-black text-[10px]">P</div>
            <span className="text-sm font-black text-slate-800 tracking-tight">Park<span className="text-blue-600">SOL</span></span>
          </div>
          <div className="w-12"></div>
        </div>
      </nav>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-8"
        >
          {/* Main Status Header */}
          <div className="bg-white rounded-[3rem] p-10 shadow-xl shadow-blue-50 border border-slate-100 relative overflow-hidden">
            {/* Background Accent */}
            <div className={`absolute top-0 right-0 w-64 h-64 blur-3xl opacity-10 -mr-20 -mt-20 ${isOpen ? 'bg-emerald-400' : 'bg-rose-400'}`}></div>
            
            <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-8">
              <div className="space-y-4">
                <h1 className="text-4xl md:text-5xl font-black text-slate-900 tracking-tighter uppercase">{parking.name}</h1>
                <p className="flex items-center gap-2 text-slate-400 font-bold tracking-wider uppercase text-xs">
                  <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  {parking.location}
                </p>
                <div className={`inline-flex items-center gap-2 px-6 py-3 rounded-2xl font-black uppercase tracking-widest text-xs ${isOpen ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' : 'bg-rose-50 text-rose-600 border border-rose-100'}`}>
                   {isOpen ? '🟢 Available' : '🔴 Full Now'}
                </div>
              </div>

              <div className="bg-slate-50 rounded-[2.5rem] p-8 border border-slate-100 flex flex-col items-center">
                 <div className="flex items-baseline gap-1">
                   <span className={`text-7xl font-black tracking-tighter ${isOpen ? 'text-emerald-600' : 'text-rose-600'}`}>
                     {parking.availableSlots}
                   </span>
                   <span className="text-2xl font-black text-slate-300">/ {parking.totalSlots}</span>
                 </div>
                 <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-2">Slots Remaining</p>
              </div>
            </div>
          </div>

          {/* Detailed Info Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Occupancy Card */}
            <div className="bg-white rounded-[2.5rem] p-8 shadow-sm border border-slate-100">
               <div className="flex justify-between items-center mb-6">
                 <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest">Live Flow</h3>
                 <TrendIndicator trend={trendData.trend} label={trendData.label} />
               </div>
               
               <div className="space-y-6">
                 <div>
                    <div className="flex justify-between mb-4">
                      <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Capacity Usage</span>
                      <span className="text-xs font-black text-slate-900">{occupancyPercentage.toFixed(0)}% Full</span>
                    </div>
                    <div className="h-4 bg-slate-50 rounded-full overflow-hidden p-1 border border-slate-100">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${occupancyPercentage}%` }}
                        transition={{ duration: 1.5, ease: "circOut" }}
                        className={`h-full rounded-full ${occupancyPercentage < 50 ? 'bg-emerald-500' : occupancyPercentage < 80 ? 'bg-amber-500' : 'bg-rose-500 shadow-lg shadow-rose-200'}`}
                      />
                    </div>
                 </div>
                 <p className="text-xs text-slate-400 font-medium leading-relaxed">
                   Based on live traffic data, slots are currently being filled <strong>{trendData.trend}</strong>. Estimated wait time is minimal.
                 </p>
               </div>
            </div>

            {/* Pricing & Directions */}
            <div className="bg-white rounded-[2.5rem] p-8 shadow-sm border border-slate-100 flex flex-col justify-between">
               <div>
                  <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest mb-6">Rates & Access</h3>
                  <div className="flex items-center gap-4 bg-blue-50/50 p-6 rounded-3xl border border-blue-50 mb-6">
                     <div className="w-12 h-12 bg-blue-600 rounded-2xl flex items-center justify-center text-white text-2xl">💰</div>
                     <div>
                       <p className="text-[10px] font-black text-blue-600 uppercase tracking-widest">Standard Rate</p>
                       <p className="text-3xl font-black text-slate-900">₹{parking.pricePerHour}<span className="text-sm text-slate-400 font-bold italic lowercase pl-1">per hour</span></p>
                     </div>
                  </div>
               </div>

               <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${parking.name} ${parking.location}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="group w-full flex justify-center items-center gap-3 bg-slate-900 hover:bg-black text-white font-black uppercase tracking-widest text-xs py-5 rounded-3xl transition-all shadow-xl hover:scale-[1.02] active:scale-[0.98]"
              >
                Get Directions
                <svg className="w-4 h-4 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                </svg>
              </a>
            </div>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
