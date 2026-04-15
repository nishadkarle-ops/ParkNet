'use client';

import { useEffect, useState } from 'react';
import { getCustomerBookings, cancelBooking } from '@/app/actions/booking';
import { CustomerBooking } from '@/lib/types';
import { motion, AnimatePresence } from 'framer-motion';
import { History, Search, MapPin, Clock, IndianRupee, XCircle, FileText, Navigation } from 'lucide-react';
import Link from 'next/link';

export default function CustomerBookingsHistory() {
  const [bookings, setBookings] = useState<CustomerBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'ALL' | 'BOOKED' | 'COMPLETED' | 'CANCELLED'>('ALL');
  const [mounted, setMounted] = useState(false);

  const fetchBookings = async () => {
    setLoading(true);
    setMounted(true);
    const res = await getCustomerBookings();
    if (res.success && res.data) {
      setBookings(res.data);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  const handleCancel = async (id: string) => {
    if (confirm('Are you sure you want to cancel this booking?')) {
      const res = await cancelBooking(id);
      if (res.success) {
        fetchBookings();
      } else {
        alert(res.error);
      }
    }
  };

  const filteredBookings = bookings.filter(b => {
    if (b.status === 'ACTIVE') return false; // Always exclude active from history
    if (filter === 'ALL') return true;
    return b.status === filter;
  });

  const getStatusColor = (status: string) => {
    switch(status) {
      case 'BOOKED': return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'COMPLETED': return 'bg-slate-100 text-slate-700 border-slate-200';
      case 'CANCELLED': return 'bg-red-100 text-red-700 border-red-200';
      default: return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  return (
    <div className="p-4 sm:p-8 max-w-7xl mx-auto min-h-screen">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 mb-8">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight flex items-center gap-3">
            <History className="w-8 h-8 text-emerald-600" />
            Booking History
          </h1>
          <p className="text-slate-500 font-medium mt-1">View and manage your parking reservations.</p>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 sm:pb-0 hide-scrollbar">
          {['ALL', 'BOOKED', 'COMPLETED', 'CANCELLED'].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f as any)}
              className={`px-4 py-2 rounded-xl text-sm font-bold transition-all whitespace-nowrap ${
                filter === f 
                  ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20' 
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50 hover:border-slate-300'
              }`}
            >
              {f.charAt(0) + f.slice(1).toLowerCase()}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-32">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600"></div>
        </div>
      ) : filteredBookings.length === 0 ? (
        <div className="bg-white border border-slate-200 border-dashed rounded-3xl p-16 text-center shadow-sm">
          <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6">
            <FileText className="w-10 h-10 text-slate-300" />
          </div>
          <h3 className="text-2xl font-bold text-slate-800 mb-2">No bookings found</h3>
          <p className="text-slate-500 font-medium mb-8">You haven't made any parking reservations yet.</p>
          <Link
            href="/customer/search"
            className="inline-flex items-center gap-2 px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-lg shadow-emerald-600/20 active:scale-95 transition-all"
          >
             Book a Spot
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <AnimatePresence>
            {filteredBookings.map((booking, idx) => (
              <motion.div
                key={booking.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ delay: idx * 0.05 }}
                className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden group flex flex-col md:flex-row md:items-center justify-between gap-6"
              >
                {/* Visual Indicator Line */}
                <div className={`absolute top-0 left-0 w-1.5 h-full ${
                  booking.status === 'BOOKED' ? 'bg-blue-500' :
                  booking.status === 'ACTIVE' ? 'bg-emerald-500' :
                  booking.status === 'COMPLETED' ? 'bg-slate-400' : 'bg-red-400'
                }`}></div>

                {/* Left: Location & Status */}
                <div className="flex-1 pl-4">
                  <span className={`inline-block px-3 py-1 text-xs font-bold rounded-md border mb-3 ${getStatusColor(booking.status)}`}>
                    {booking.status}
                  </span>
                  <h3 className="text-xl font-black text-slate-900 group-hover:text-emerald-600 transition-colors">
                    {booking.parkingLotName || 'Parking Lot'}
                  </h3>
                  <div className="flex items-center gap-1.5 text-slate-500 font-medium mt-1.5">
                    <MapPin className="w-4 h-4 text-emerald-500" />
                    {booking.parkingLotLocation || 'Location unavailable'}
                    {booking.parkingArea && <span className="font-bold text-emerald-600"> • {booking.parkingArea}</span>}
                  </div>
                </div>

                {/* Middle: Details */}
                <div className="flex-1 grid grid-cols-2 gap-4 border-y md:border-y-0 md:border-l border-slate-100 py-4 md:py-0 md:pl-6">
                  <div>
                    <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">Vehicle Plate</p>
                    <p className="font-bold text-slate-800 bg-slate-50 px-2 py-1 rounded inline-block border border-slate-200">{booking.vehiclePlate}</p>
                  </div>
                  <div>
                    <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">Duration</p>
                    <p className="font-bold text-slate-800 flex items-center gap-1"><Clock className="w-4 h-4 text-slate-400"/> {booking.duration} hr(s)</p>
                  </div>
                  <div>
                    <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">Amount / Hour</p>
                    <p className="font-bold text-slate-800 flex items-center gap-1">₹{Math.round(booking.totalCharge / booking.duration)}</p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">Entry Time</p>
                    <p className="font-bold text-slate-800">{mounted ? new Date(booking.entryTime).toLocaleString() : '...'}</p>
                  </div>
                </div>

                {/* Right: Price & Actions */}
                <div className="flex md:flex-col items-center justify-between md:items-end md:justify-center md:pl-6 md:border-l border-slate-100 min-w-[140px]">
                  <div className="text-left md:text-right">
                    <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">Total Payable</p>
                    <p className="text-3xl font-black text-slate-900 flex items-center md:justify-end">
                      ₹{booking.totalCharge}
                    </p>
                    <p className="text-[10px] font-bold text-emerald-600 uppercase mt-1">₹{booking.advancePayment || Math.round(booking.totalCharge * 0.5)} Advance Paid</p>
                  </div>
                  
                  <div className="flex gap-2 mt-4">
                    {booking.latitude && booking.longitude && (
                      <a
                        href={`google.navigation:q=${booking.latitude},${booking.longitude}`}
                        className="px-4 py-2 bg-emerald-50 text-emerald-600 font-bold text-sm rounded-lg hover:bg-emerald-100 transition-colors flex items-center gap-1.5 border border-emerald-100"
                      >
                        <Navigation size={14} className="rotate-45" /> Directions
                      </a>
                    )}
                    
                    {booking.status === 'BOOKED' && (
                       <button
                         onClick={() => handleCancel(booking.id)}
                         className="px-4 py-2 bg-red-50 text-red-600 font-bold text-sm rounded-lg hover:bg-red-100 transition-colors flex items-center gap-1.5"
                       >
                         <XCircle className="w-4 h-4" /> Cancel
                       </button>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
