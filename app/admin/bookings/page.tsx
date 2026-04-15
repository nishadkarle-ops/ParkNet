'use client';

import React, { useState, useEffect } from 'react';
import { getBookings, cancelSession } from '@/app/actions/admin';
import { 
  Clock, 
  Search, 
  ArrowLeft,
  Car,
  Activity,
  CheckCircle2,
  AlertCircle,
  MapPin,
  Calendar,
  CreditCard,
  Hash
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';

export default function BookingMonitorPage() {
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    loadBookings();
  }, []);

  const loadBookings = async () => {
    setLoading(true);
    const res = await getBookings();
    if (res.success) setBookings(res.data || []);
    setLoading(false);
  };
  
  const handleCancelSession = async (id: string, type: 'PORTAL' | 'WALK-IN') => {
    if (!window.confirm('Are you sure you want to cancel this active booking? This will terminate the session immediately.')) return;
    
    setLoading(true);
    const res = await cancelSession(id, type);
    if (res.success) {
      await loadBookings();
    } else {
      alert(res.error || 'Failed to cancel session');
      setLoading(false);
    }
  };

  const filteredBookings = bookings.filter(b => 
    b.vehiclePlate.toLowerCase().includes(searchQuery.toLowerCase()) || 
    b.parkingLotName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    b.id.includes(searchQuery)
  );

  const getStatusStyle = (status: string) => {
    switch (status) {
      case 'ACTIVE': return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
      case 'BOOKED': return 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20';
      case 'COMPLETED': return 'bg-slate-500/10 text-slate-400 border-slate-500/20';
      case 'CANCELLED': return 'bg-rose-500/10 text-rose-400 border-rose-500/20';
      case 'PENDING': return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
      default: return 'bg-slate-800 text-slate-400';
    }
  };

  return (
    <div className="min-h-screen bg-[#0f172a] text-slate-200 p-6 lg:p-10">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
          <div>
            <Link href="/admin" className="inline-flex items-center text-indigo-400 hover:text-indigo-300 text-sm font-bold mb-4 transition-colors">
              <ArrowLeft size={16} className="mr-2" />
              Back to Nexus
            </Link>
            <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
              <Activity className="text-rose-500" size={32} />
              Session Monitor
            </h1>
            <p className="text-slate-400 font-medium mt-1">Real-time observability of all parking sessions across the platform</p>
          </div>

          <div className="flex items-center gap-4 bg-slate-900/50 p-4 rounded-2xl border border-slate-800">
            <div className="text-right">
                <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Active Pulse</p>
                <p className="text-lg font-black text-emerald-400">{bookings.filter(b => b.status === 'ACTIVE').length}</p>
            </div>
            <div className="w-px h-8 bg-slate-800" />
            <div className="text-right">
                <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Total Volume</p>
                <p className="text-lg font-black text-white">{bookings.length}</p>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="relative mb-8">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
          <input 
            type="text" 
            placeholder="Search by plate number, location or session ID..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full bg-[#1e293b] border border-slate-800 rounded-2xl pl-12 pr-4 py-4 focus:ring-2 focus:ring-rose-600 outline-none transition-all font-bold text-slate-200"
          />
        </div>

        {/* Booking Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
          {loading ? (
            Array(6).fill(0).map((_, i) => (
              <div key={i} className="h-48 rounded-3xl bg-slate-800/20 animate-pulse border border-slate-800" />
            ))
          ) : filteredBookings.length === 0 ? (
            <div className="col-span-full py-20 text-center">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-slate-800 mb-4 text-slate-600">
                    <Clock size={32} />
                </div>
                <p className="text-slate-500 font-bold">No sessions matching your filters</p>
            </div>
          ) : filteredBookings.map(session => (
            <motion.div 
              layout
              key={session.id}
              className="bg-[#1e293b]/40 backdrop-blur-xl border border-slate-800 rounded-3xl p-6 hover:border-slate-700 transition-all group relative overflow-hidden"
            >
              <div className="flex justify-between items-start mb-6">
                <div className="flex items-center gap-3">
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-black text-sm shadow-xl ${
                    session.type === 'PORTAL' ? 'bg-indigo-600/20 text-indigo-400 shadow-indigo-500/10' : 'bg-emerald-600/20 text-emerald-400 shadow-emerald-500/10'
                  }`}>
                    {session.type === 'PORTAL' ? 'P' : 'W'}
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-white tracking-tight leading-none mb-1">{session.vehiclePlate}</h3>
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{session.type} SESSION</span>
                  </div>
                </div>
                <span className={`px-2.5 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest border ${getStatusStyle(session.status)}`}>
                  {session.status}
                </span>
              </div>

              <div className="space-y-3 mb-6">
                <div className="flex items-center gap-3 text-slate-400">
                    <MapPin size={14} className="text-slate-600 shrink-0" />
                    <span className="text-xs font-bold truncate">{session.parkingLotName || 'Unknown Estate'}</span>
                </div>
                <div className="flex items-center gap-3 text-slate-400">
                    <Calendar size={14} className="text-slate-600 shrink-0" />
                    <span className="text-xs font-bold">{mounted ? new Date(session.entryTime).toLocaleString() : '...'}</span>
                </div>
                <div className="flex items-center gap-3 text-slate-400">
                    <Hash size={14} className="text-slate-600 shrink-0" />
                    <span className="text-[10px] font-mono opacity-50">{session.id}</span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-slate-800">
                <div className="flex items-center gap-2">
                    <CreditCard size={14} className="text-slate-600" />
                    <span className="text-xs font-black text-white">₹{session.totalCharge || 0}</span>
                </div>
                <div className="flex items-center gap-3">
                    {session.status === 'ACTIVE' && (
                      <button 
                        onClick={() => handleCancelSession(session.id, session.type)}
                        className="text-[10px] font-black text-rose-500 hover:text-rose-400 uppercase tracking-widest bg-rose-500/10 px-3 py-1 rounded-lg border border-rose-500/20 transition-all"
                      >
                        Cancel
                      </button>
                    )}
                    <div className="flex items-center gap-1.5">
                        <div className={`w-2 h-2 rounded-full ${session.status === 'ACTIVE' ? 'bg-emerald-500 animate-pulse' : 'bg-slate-700'}`} />
                        <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">
                            {session.status === 'ACTIVE' ? 'LIVE' : 'RECORDED'}
                        </span>
                    </div>
                </div>
              </div>
              
              {/* Subtle background ID overlay */}
              <span className="absolute -bottom-2 -right-2 text-8xl font-black text-white/[0.02] pointer-events-none select-none">
                {session.type === 'PORTAL' ? 'PRTL' : 'WLKN'}
              </span>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
