'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Search as SearchIcon, MapPin, IndianRupee, Car, Bike } from 'lucide-react';
import { getAllConfirmParkings } from '@/app/actions/explore';
import CustomerBookingModal from '../components/BookingModal';

export default function CustomerSearch() {
  const [parkings, setParkings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Modal State
  const [selectedParking, setSelectedParking] = useState<any | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    const fetchParkings = async () => {
      setLoading(true);
      const res = await getAllConfirmParkings(); // Re-use explore logic to get available slots
      if (res.success && res.data) {
        setParkings(res.data);
      }
      setLoading(false);
    };
    fetchParkings();
  }, [isModalOpen]); // Refresh after modal closes to get updated slots

  const handleBookClick = (parking: any) => {
    setSelectedParking(parking);
    setIsModalOpen(true);
  };

  const filteredParkings = parkings.filter(p => 
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    p.location.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="p-4 sm:p-8 max-w-7xl mx-auto min-h-screen">
      <CustomerBookingModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        parking={selectedParking} 
      />

      <div className="mb-8 bg-gradient-to-br from-emerald-600 to-teal-700 rounded-3xl p-8 sm:p-12 text-white shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3" />
        <div className="relative z-10 max-w-2xl">
          <h1 className="text-4xl sm:text-5xl font-black mb-4 tracking-tight">Find Your Spot</h1>
          <p className="text-emerald-100 text-lg font-medium mb-8">Search for available parking areas across the city and book instantly.</p>
          
          <div className="relative group">
            <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none">
              <SearchIcon className="w-6 h-6 text-slate-400 group-focus-within:text-emerald-500 transition-colors" />
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by mall, landmark, or street..."
              className="w-full pl-14 pr-6 py-5 bg-white rounded-2xl text-slate-800 font-bold focus:outline-none shadow-lg placeholder:font-medium placeholder:text-slate-400"
            />
          </div>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1,2,3,4,5,6].map(i => (
            <div key={i} className="bg-white rounded-2xl h-64 animate-pulse border border-slate-100"></div>
          ))}
        </div>
      ) : filteredParkings.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-3xl border border-slate-200 border-dashed">
          <div className="w-20 h-20 bg-slate-50 text-slate-300 rounded-full flex items-center justify-center mx-auto mb-4">
            <SearchIcon className="w-10 h-10" />
          </div>
          <h3 className="text-xl font-bold text-slate-800 mb-2">No parking spots found</h3>
          <p className="text-slate-500 font-medium">Try adjusting your search query.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredParkings.map((parking, index) => (
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              key={parking.id}
              className="bg-white rounded-3xl border border-slate-100 p-6 flex flex-col hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group"
            >
              <div className="flex justify-between items-start mb-6">
                <div>
                  <h3 className="text-xl font-black text-slate-900 group-hover:text-emerald-600 transition-colors">{parking.name}</h3>
                  <div className="flex items-center gap-1.5 text-slate-500 font-medium text-sm mt-1">
                    <MapPin className="w-4 h-4 text-emerald-500" />
                    {parking.location}
                    {parking.parkingArea && <span className="text-slate-400"> • {parking.parkingArea}</span>}
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  <div className="bg-indigo-50 px-3 py-1.5 rounded-lg border border-indigo-100 text-center min-w-[70px]">
                    <div className="flex items-center justify-center gap-1 mb-0.5">
                      <Car size={10} className="text-indigo-600" />
                      <span className="text-[8px] font-bold text-indigo-800 uppercase tracking-tighter">Car</span>
                    </div>
                    <span className="block text-xl font-black text-indigo-600 leading-none">{parking.availableCarSlots}</span>
                  </div>
                  <div className="bg-purple-50 px-3 py-1.5 rounded-lg border border-purple-100 text-center min-w-[70px]">
                    <div className="flex items-center justify-center gap-1 mb-0.5">
                      <Bike size={10} className="text-purple-600" />
                      <span className="text-[8px] font-bold text-purple-800 uppercase tracking-tighter">Bike</span>
                    </div>
                    <span className="block text-xl font-black text-purple-600 leading-none">{parking.availableBikeSlots}</span>
                  </div>
                </div>
              </div>

              <div className="mt-auto pt-6 border-t border-slate-100 flex items-center justify-between">
                <div className="flex gap-4">
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">Car Rate</p>
                    <p className="text-xl font-black text-slate-900 flex items-baseline">
                      ₹{parking.carRate}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">Bike Rate</p>
                    <p className="text-xl font-black text-slate-900 flex items-baseline">
                      ₹{parking.bikeRate}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => handleBookClick(parking)}
                  disabled={parking.availableSlots === 0}
                  className="px-6 py-3 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl disabled:opacity-50 disabled:cursor-not-allowed transition-colors active:scale-95 flex items-center gap-2"
                >
                  <Car className="w-4 h-4" />
                  {parking.availableSlots === 0 ? 'Full' : 'Book Now'}
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
