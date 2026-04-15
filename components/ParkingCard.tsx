'use client';

import Link from 'next/link';
import { motion, animate } from 'framer-motion';
import React, { useEffect, useState, memo } from 'react';
import { historyService } from '@/services/historyService';
import TrendIndicator from '@/components/TrendIndicator';
import { ParkingData } from '@/services/parkingApi';

interface SlotCounterProps {
  value: number;
}

function SlotCounter({ value }: SlotCounterProps) {
  const [displayValue, setDisplayValue] = useState(value);

  useEffect(() => {
    const controls = animate(displayValue, value, {
      duration: 0.8,
      onUpdate: (latest) => setDisplayValue(Math.round(latest)),
    });
    return () => controls.stop();
  }, [value, displayValue]);

  return <span className="tabular-nums">{displayValue}</span>;
}

interface ParkingCardProps {
  parking: ParkingData;
  onReserve?: (parking: ParkingData) => void;
}

const ParkingCard = memo(({ parking, onReserve }: ParkingCardProps) => {
  const isOpen = parking.availableSlots > 0;
  const occupancyPercentage = ((parking.totalSlots - parking.availableSlots) / parking.totalSlots) * 100;
  const trendData = historyService.calculateTrend(parking.id.toString());

  // Determine trend color and icon
  const getTrendVisuals = () => {
    if (trendData.trend === 'increasing') return { color: 'text-emerald-500', bg: 'bg-emerald-50', icon: '↗️' };
    if (trendData.trend === 'decreasing') return { color: 'text-rose-500', bg: 'bg-rose-50', icon: '↘️' };
    return { color: 'text-slate-400', bg: 'bg-slate-50', icon: '➡️' };
  };

  const trend = getTrendVisuals();

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -6 }}
      transition={{ duration: 0.3 }}
    >
      <Link href={`/parking/${parking.id}`} className="block group relative">
        <div className="bg-white rounded-[2rem] p-5 shadow-sm border border-slate-100 group-hover:shadow-xl group-hover:shadow-blue-100/50 transition-all duration-300 relative overflow-hidden">
          
          {/* Availability Pulse */}
          {isOpen && (
            <div className="absolute top-6 right-6">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
              </span>
            </div>
          )}

          {/* Card Header */}
          <div className="mb-6">
            <h3 className="text-2xl font-black text-slate-800 mb-1 group-hover:text-blue-600 transition-colors uppercase tracking-tight">
              {parking.name}
            </h3>
            <div className="flex items-center gap-1.5 text-slate-400 font-bold text-xs uppercase tracking-widest">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              {parking.location}
            </div>
          </div>

          {/* Main Slot Display */}
          <div className="bg-slate-50 rounded-3xl p-6 mb-6 flex flex-col items-center justify-center border border-slate-100 group-hover:bg-blue-50/50 transition-colors">
            <div className="flex items-baseline gap-1">
              <span className={`text-6xl font-black tracking-tighter ${isOpen ? 'text-emerald-600' : 'text-rose-600'}`}>
                <SlotCounter value={parking.availableSlots} />
              </span>
              <span className="text-xl font-black text-slate-300">/ {parking.totalSlots}</span>
            </div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-2">Available Now</p>
          </div>

          {/* Occupancy & Trend */}
          <div className="space-y-4">
            {/* Trend Badge */}
            <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full ${trend.bg} ${trend.color} text-[10px] font-black uppercase tracking-wider`}>
               {trend.icon} {trendData.label || 'Stable'}
            </div>

            {/* Progress Bar */}
            <div className="relative pt-1">
              <div className="flex mb-2 items-center justify-between">
                {/* ... existing code ... */}
                <div>
                   <span className="text-[10px] font-black inline-block py-1 pr-2 uppercase text-slate-400 tracking-wider">
                     Live Occupancy
                   </span>
                </div>
                 {/* ... existing code ... */}
              </div>
              <div className="overflow-hidden h-2 text-xs flex rounded-full bg-slate-100">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${occupancyPercentage}%` }}
                  transition={{ duration: 1, ease: 'circOut' }}
                  className={`shadow-none flex flex-col text-center whitespace-nowrap text-white justify-center ${
                    occupancyPercentage < 50 ? 'bg-emerald-500' : occupancyPercentage < 80 ? 'bg-amber-500' : 'bg-rose-500'
                  }`}
                ></motion.div>
              </div>
            </div>

            {/* Bottom Info & Action */}
            <div className="pt-4 border-t border-dashed border-slate-200 flex items-center justify-between">
              <div className="flex flex-col">
                <span className="text-[10px] font-black text-slate-400 uppercase">Rate</span>
                <span className="text-xl font-black text-slate-800">₹{parking.pricePerHour}<span className="text-xs text-slate-400">/hr</span></span>
              </div>
              
              <div className="flex gap-2">
                  {isOpen && onReserve ? (
                      <button
                        onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            onReserve(parking);
                        }}
                        className="px-4 py-2 bg-slate-900 text-white text-xs font-bold uppercase tracking-wider rounded-xl hover:bg-black transition-colors shadow-lg shadow-slate-200"
                      >
                        Reserve
                      </button>
                  ) : null}
                  
                  <div className="h-10 w-10 bg-slate-100 rounded-xl flex items-center justify-center text-slate-400 group-hover:bg-blue-600 group-hover:text-white transition-all transform group-hover:rotate-45">
                     <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                       <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                     </svg>
                  </div>
              </div>
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  );
});

ParkingCard.displayName = 'ParkingCard';
export default ParkingCard;
