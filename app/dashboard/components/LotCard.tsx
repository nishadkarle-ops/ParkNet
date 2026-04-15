'use client';

import React from 'react';
import Link from 'next/link';
import { MapPin, TrendingUp, TrendingDown, Minus, ChevronRight, Car, Bike } from 'lucide-react';

import { ParkingLot } from '@/lib/types';

interface LotCardProps {
  lot: ParkingLot;
}

export default function LotCard({ lot }: LotCardProps) {
  const occupancyPercentage = Math.round((lot.occupiedSlots / lot.totalSlots) * 100);
  const availableSlots = lot.totalSlots - lot.occupiedSlots;
  const isNearFull = occupancyPercentage >= 80;
  const isMedium = occupancyPercentage >= 50 && occupancyPercentage < 80;
  
  // Simulated trend (in production, calculate from historical data)
  const trend = occupancyPercentage > 60 ? 'up' : occupancyPercentage < 40 ? 'down' : 'stable';

  return (
    <Link href={`/dashboard/parking/${lot.id}`}>
      <div className="group relative overflow-hidden rounded-2xl bg-white/40 backdrop-blur-xl border border-white/20 shadow-lg shadow-slate-900/5 hover:shadow-xl hover:shadow-indigo-500/10 transition-all duration-500 hover:-translate-y-1">
        {/* Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 via-transparent to-purple-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
        
        {/* Content */}
        <div className="relative p-5">
          {/* Header */}
          <div className="flex items-start justify-between mb-4">
            <div className="flex-1 min-w-0">
              <h3 className="text-lg font-bold text-slate-900 tracking-tight truncate group-hover:text-indigo-600 transition-colors">
                {lot.name}
              </h3>
              <div className="flex items-center gap-1.5 mt-1 text-xs text-slate-500">
                <MapPin size={12} className="flex-shrink-0" />
                <span className="truncate font-medium">{lot.location}</span>
              </div>
            </div>
            
            {/* Live Indicator */}
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200/50">
              <div className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </div>
              <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider">Live</span>
            </div>
          </div>

          {/* Occupancy Stats - Compact Horizontal Layout */}
          <div className="flex items-center gap-4 mb-4">
            {/* Circular Progress Ring */}
            <div className="relative flex-shrink-0">
              <svg className="w-16 h-16 -rotate-90">
                {/* Background Circle */}
                <circle
                  cx="32"
                  cy="32"
                  r="28"
                  stroke="currentColor"
                  strokeWidth="4"
                  fill="none"
                  className="text-slate-100"
                />
                {/* Progress Circle */}
                <circle
                  cx="32"
                  cy="32"
                  r="28"
                  stroke="currentColor"
                  strokeWidth="4"
                  fill="none"
                  strokeDasharray={`${2 * Math.PI * 28}`}
                  strokeDashoffset={`${2 * Math.PI * 28 * (1 - occupancyPercentage / 100)}`}
                  className={`transition-all duration-1000 ${
                    isNearFull ? 'text-rose-500' : isMedium ? 'text-amber-500' : 'text-emerald-500'
                  }`}
                  strokeLinecap="round"
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className={`text-lg font-black tabular-nums ${
                  isNearFull ? 'text-rose-600' : isMedium ? 'text-amber-600' : 'text-emerald-600'
                }`}>
                  {occupancyPercentage}%
                </span>
              </div>
            </div>

            {/* Stats Breakdown */}
            <div className="flex-1 grid grid-cols-2 gap-3">
              <div className="bg-slate-50/50 rounded-xl p-2 border border-slate-100">
                <div className="flex items-center gap-1.5 mb-1">
                  <Car size={14} className="text-indigo-500" />
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Cars</span>
                </div>
                <div className="flex items-baseline gap-1">
                  <span className="text-xl font-black text-slate-900 tabular-nums">{lot.carSlots - (lot.carOccupied || 0)}</span>
                  <span className="text-[10px] font-bold text-slate-400">/ {lot.carSlots}</span>
                </div>
              </div>
              <div className="bg-slate-50/50 rounded-xl p-2 border border-slate-100">
                <div className="flex items-center gap-1.5 mb-1">
                  <Bike size={14} className="text-purple-500" />
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Bikes</span>
                </div>
                <div className="flex items-baseline gap-1">
                  <span className="text-xl font-black text-slate-900 tabular-nums">{lot.bikeSlots - (lot.bikeOccupied || 0)}</span>
                  <span className="text-[10px] font-bold text-slate-400">/ {lot.bikeSlots}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Thin Gradient Progress Line */}
          <div className="h-1 w-full bg-slate-100 rounded-full overflow-hidden mb-4">
            <div 
              className={`h-full rounded-full transition-all duration-1000 ${
                isNearFull 
                  ? 'bg-gradient-to-r from-rose-500 to-rose-600' 
                  : isMedium 
                  ? 'bg-gradient-to-r from-amber-500 to-amber-600' 
                  : 'bg-gradient-to-r from-emerald-500 to-emerald-600'
              }`}
              style={{ width: `${occupancyPercentage}%` }}
            />
          </div>

          {/* Footer - Rate & Action */}
          <div className="flex items-center justify-between pt-3 border-t border-slate-200/50">
            <div className="flex gap-4">
              <div>
                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-0.5 flex items-center gap-1"><Car size={10}/> Car</div>
                <div className="text-lg font-black text-slate-900">
                    ₹{lot.carRate}
                    <span className="text-[10px] font-medium text-slate-400 ml-0.5">/hr</span>
                </div>
              </div>
              <div>
                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-0.5 flex items-center gap-1"><Bike size={10}/> Bike</div>
                <div className="text-lg font-black text-slate-900">
                    ₹{lot.bikeRate}
                    <span className="text-[10px] font-medium text-slate-400 ml-0.5">/hr</span>
                </div>
              </div>
            </div>
            
            <div className="flex items-center gap-1.5 text-indigo-600 group-hover:text-indigo-700 transition-colors">
              <span className="text-xs font-bold uppercase tracking-wider">View</span>
              <ChevronRight size={16} className="group-hover:translate-x-0.5 transition-transform" />
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
}
