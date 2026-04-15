'use client';

import { useState, useEffect, Suspense, useMemo } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import ParkingList from '@/components/ParkingList';
import FilterBar from '@/components/FilterBar';
import SkeletonCard from '@/components/SkeletonCard';
import ReservationModal from '@/components/ReservationModal';
import { fetchParkings } from '@/services/parkingApi';
import { historyService } from '@/services/historyService';
import { ParkingData } from '@/services/parkingApi';

interface ParkingWithDistance extends ParkingData {
  distance?: number;
}

function HomeContent() {
  const [parkings, setParkings] = useState<ParkingData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [cachedData, setCachedData] = useState<ParkingData[] | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isOffline, setIsOffline] = useState(false);

  // Reservation State
  const [selectedParking, setSelectedParking] = useState<ParkingData | null>(null);
  const [isReservationOpen, setIsReservationOpen] = useState(false);

  // Filter params
  const searchParams = useSearchParams();
  const router = useRouter();
  const query = searchParams.get('q') || '';
  const availableOnly = searchParams.get('available') === 'true';
  const sortBy = searchParams.get('sort') || 'default';
  const nearby = searchParams.get('nearby') === 'true';

  // Network status detection
  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);

    setIsOffline(!navigator.onLine);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Filter/Sort logic (Memoized for performance)
  const filteredParkings = useMemo(() => {
    let result: ParkingWithDistance[] = [...parkings];

    // Search
    if (query) {
      const q = query.toLowerCase();
      result = result.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.location.toLowerCase().includes(q)
      );
    }

    // Available Only
    if (availableOnly) {
      result = result.filter((p) => p.availableSlots > 0);
    }

    // Nearby simulation
    if (nearby) {
      result = result.map(p => ({
        ...p,
        distance: parseFloat((Math.random() * 2 + 0.1).toFixed(1)) // Random distance
      })).sort((a, b) => (a.distance || 0) - (b.distance || 0));
    }

    // Sorting
    if (!nearby) {
      result.sort((a, b) => {
        switch (sortBy) {
          case 'price_asc':
            return a.pricePerHour - b.pricePerHour;
          case 'price_desc':
            return b.pricePerHour - a.pricePerHour;
          case 'slots_desc':
            return b.availableSlots - a.availableSlots;
          case 'name_asc':
            return a.name.localeCompare(b.name);
          default:
            return 0;
        }
      });
    }

    return result;
  }, [parkings, query, availableOnly, sortBy, nearby]);

  // Fetch parking data (Stale-While-Revalidate)
  const loadParkings = async (isAutoRefresh = false) => {
    if (isOffline) return;

    if (!isAutoRefresh && parkings.length === 0) {
      setLoading(true);
    } else {
      setIsRefreshing(true);
    }
    
    setError(null);

    const result = await fetchParkings();

    if (result.success && result.data) {
      setParkings(result.data);
      setCachedData(result.data);
      setLastUpdated(new Date());
      setError(null);

      // Record history
      result.data.forEach(p => {
        historyService.addRecord(p.id.toString(), p.availableSlots);
      });
    } else {
      setError(result.error || 'Unknown error');
      if (cachedData) setParkings(cachedData);
    }

    setLoading(false);
    setIsRefreshing(false);
  };

  // Initial load
  useEffect(() => {
    loadParkings();
  }, [isOffline]);

  // Auto-refresh every 10 seconds
  useEffect(() => {
    if (isOffline) return;

    const interval = setInterval(() => {
      loadParkings(true);
    }, 10000);

    return () => clearInterval(interval);
  }, [cachedData, isOffline]);

  // Manual refresh
  const handleRefresh = () => {
    loadParkings();
  };

  const handleReserve = (parking: ParkingData) => {
    router.push('/customer/login');
  };

  // Format last updated time
  const formatLastUpdated = () => {
    if (!lastUpdated) return '';
    const now = new Date();
    const diff = Math.floor((now.getTime() - lastUpdated.getTime()) / 1000); // seconds
    
    if (diff < 60) return `${diff}s ago`;
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    return lastUpdated.toLocaleTimeString();
  };

  return (
    <main className="min-h-screen bg-slate-50 transition-colors duration-500">
      {/* Reservation Modal */}
      <ReservationModal 
        isOpen={isReservationOpen} 
        onClose={() => setIsReservationOpen(false)} 
        parking={selectedParking} 
      />

      {/* Offline Banner */}
      <AnimatePresence>
        {isOffline && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="bg-red-600 text-white text-center py-2 text-sm font-semibold sticky top-0 z-50 overflow-hidden"
          >
            You're offline — showing last available data
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <header className="bg-white shadow-sm border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
                {nearby ? 'Parking Near You' : 'Explore Parking'}
              </h1>
              <p className="text-slate-500 font-medium">
                {nearby ? 'Showing closest available spots' : 'Find your perfect parking spot'}
              </p>
            </div>
            {lastUpdated && (
              <div className="flex items-center gap-2 text-sm text-slate-400 bg-slate-50 px-3 py-1 rounded-full border border-slate-100">
                <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></div>
                Last updated: {formatLastUpdated()}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Error Banner */}
      {error && !isOffline && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-3">
              <svg className="w-5 h-5 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <div>
                <p className="text-sm font-semibold text-amber-800">
                  Network Issue: {error}
                </p>
                {cachedData && (
                  <p className="text-xs text-amber-600 mt-0.5">
                    Showing cached results for now.
                  </p>
                )}
              </div>
            </div>
            <button
              onClick={handleRefresh}
              disabled={loading}
              className="px-4 py-2 bg-amber-600 hover:bg-amber-700 disabled:bg-amber-400 text-white text-sm font-bold rounded-lg transition-colors shadow-sm"
            >
              Retry
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Search & Filter Bar */}
        <FilterBar />

        {/* Loading State - Skeletons */}
        {loading && !cachedData ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : parkings.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <div className="w-24 h-24 bg-slate-100 rounded-full flex items-center justify-center mb-6">
              <svg className="w-12 h-12 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
              </svg>
            </div>
            <h3 className="text-2xl font-bold text-slate-800 mb-2">
              No Parkings Found
            </h3>
            <p className="text-slate-500 max-w-sm mx-auto mb-8">
              We couldn't retrieve any parking locations right now. Check back in a moment!
            </p>
            <button
              onClick={handleRefresh}
              disabled={loading || isOffline}
              className="px-8 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-bold rounded-xl transition-all shadow-lg hover:shadow-blue-200 active:scale-95"
            >
              Refresh Now
            </button>
          </div>
        ) : filteredParkings.length === 0 ? (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center justify-center py-24 text-center"
          >
             <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4">
               <svg className="w-8 h-8 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
               </svg>
             </div>
            <h3 className="text-xl font-bold text-slate-800 mb-1">
              Zero matches
            </h3>
            <p className="text-slate-500">
              Try changing your search or clearing filters.
            </p>
          </motion.div>
        ) : (
          <div className="space-y-8">
            {/* Stats Summary */}
            <motion.div 
              layout
              className="grid grid-cols-2 sm:grid-cols-4 gap-4"
            >
              <StatItem 
                label={parkings.length === filteredParkings.length ? 'Locations' : 'Results'} 
                value={filteredParkings.length}
                color="text-blue-600"
                isRefreshing={isRefreshing}
              />
              <StatItem 
                label="Available" 
                value={filteredParkings.filter(p => p.availableSlots > 0).length}
                color="text-emerald-600"
              />
              <StatItem 
                label="Total Ops" 
                value={filteredParkings.reduce((sum, p) => sum + p.availableSlots, 0)}
                color="text-indigo-600"
              />
              <StatItem 
                label="Capacity" 
                value={filteredParkings.reduce((sum, p) => sum + p.totalSlots, 0)}
                color="text-slate-600"
              />
            </motion.div>

            {/* Parking List */}
            <ParkingList parkings={filteredParkings} onReserve={handleReserve} />
          </div>
        )}
      </div>

      <footer className="mt-20 py-10 border-t border-slate-200">
        <p className="text-center text-slate-400 text-sm font-medium">
          © 2026 Smart Parking Finder • Vibrant Edition
        </p>
      </footer>
    </main>
  );
}

interface StatItemProps {
  label: string;
  value: number;
  color: string;
  isRefreshing?: boolean;
}

function StatItem({ label, value, color, isRefreshing }: StatItemProps) {
  return (
    <div className="bg-white rounded-xl shadow-sm p-4 text-center border border-slate-100 relative overflow-hidden group hover:shadow-md transition-shadow">
      {isRefreshing && (
        <div className="absolute top-2 right-2">
          <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-blue-600"></div>
        </div>
      )}
      <p className={`text-2xl font-black ${color}`}>{value}</p>
      <p className="text-xs text-slate-500 mt-1 uppercase font-bold tracking-wider">{label}</p>
    </div>
  );
}

export default function Explore() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="flex flex-col items-center gap-4">
          <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-blue-600"></div>
          <p className="text-slate-400 font-bold animate-pulse">Initializing Explore...</p>
        </div>
      </div>
    }>
      <HomeContent />
    </Suspense>
  );
}
