'use client';

import React, { Suspense, useCallback, useState, useEffect } from 'react';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';

function FilterBarContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Get current values from URL
  const query = searchParams.get('q') || '';
  const availableOnly = searchParams.get('available') === 'true';
  const sortBy = searchParams.get('sort') || 'default';

  // Create a new URLSearchParams object to update query string
  const createQueryString = useCallback(
    (name: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (value === null || value === '') {
        params.delete(name);
      } else {
        params.set(name, value);
      }
      return params.toString();
    },
    [searchParams]
  );

  const updateURL = (name: string, value: string) => {
    const queryString = createQueryString(name, value);
    router.push(`${pathname}?${queryString}`, { scroll: false });
  };

  const [isDemo, setIsDemo] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setIsDemo(localStorage.getItem('demo_mode') === 'true');
    }
  }, []);

  const toggleDemo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.checked;
    setIsDemo(val);
    if (typeof window !== 'undefined') {
      localStorage.setItem('demo_mode', val ? 'true' : 'false');
      window.location.reload(); // Reload to apply demo mode globally
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white/80 backdrop-blur-xl rounded-[2.5rem] p-3 mb-10 border border-slate-100 shadow-xl shadow-blue-50/50 sticky top-6 z-40 transition-all"
    >
      <div className="flex flex-col md:flex-row gap-2">
        {/* Search Input */}
        <div className="flex-1 relative group">
          <div className="absolute inset-y-0 left-5 flex items-center pointer-events-none">
            <svg className="h-5 w-5 text-slate-300 group-focus-within:text-blue-600 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          <input
            type="text"
            className="block w-full pl-14 pr-6 py-4 bg-slate-50 border-none rounded-[2rem] text-slate-800 placeholder-slate-300 font-bold focus:ring-2 focus:ring-blue-600/20 transition-all outline-none"
            placeholder="Find area or venue..."
            defaultValue={query}
            onChange={(e) => {
              const value = e.target.value;
              const timeoutId = setTimeout(() => updateURL('q', value), 300);
              return () => clearTimeout(timeoutId);
            }}
          />
        </div>

        {/* Filters Group */}
        <div className="flex flex-wrap md:flex-row gap-2 items-center px-2">
          {/* Availability Toggle */}
          <label className="flex items-center gap-3 px-6 py-4 bg-slate-50 rounded-[2rem] cursor-pointer select-none border border-transparent hover:border-emerald-100 transition-all">
            <input
              type="checkbox"
              className="w-5 h-5 text-emerald-600 border-slate-300 rounded-lg focus:ring-emerald-500 cursor-pointer transition-all"
              checked={availableOnly}
              onChange={(e) => updateURL('available', e.target.checked ? 'true' : '')}
            />
            <span className="text-xs font-black text-slate-600 uppercase tracking-widest">Open Now</span>
          </label>

          {/* Sort Dropdown */}
          <div className="relative">
            <select
              className="appearance-none block w-full md:w-52 pl-6 pr-12 py-4 bg-slate-50 rounded-[2rem] text-xs font-black uppercase tracking-widest text-slate-600 cursor-pointer focus:ring-2 focus:ring-blue-600/20 outline-none transition-all"
              value={sortBy}
              onChange={(e) => updateURL('sort', e.target.value)}
            >
              <option value="default">✨ Top Rated</option>
              <option value="price_asc">💰 Lowest Price</option>
              <option value="price_desc">💎 Premium First</option>
              <option value="slots_desc">🚀 Most Slots</option>
              <option value="name_asc">🔤 Alphabetic</option>
            </select>
            <div className="absolute right-5 top-1/2 -translate-y-1/2 pointer-events-none text-slate-300">
               <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M19 9l-7 7-7-7" />
               </svg>
            </div>
          </div>

          {/* Demo Mode Toggle */}
          <div className="h-4 w-px bg-slate-200 mx-2 hidden md:block"></div>
          <label className="flex items-center gap-3 px-5 py-4 bg-orange-50 rounded-[2rem] border border-orange-100/50 cursor-pointer group">
             <div className="relative inline-flex items-center">
              <input type="checkbox" checked={isDemo} onChange={toggleDemo} className="sr-only peer" />
              <div className="w-10 h-6 bg-slate-200 rounded-full peer peer-checked:bg-orange-600 transition-all after:content-[''] after:absolute after:top-1 after:left-1 after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-4"></div>
            </div>
            <span className="text-[10px] font-black text-orange-600 uppercase tracking-widest">Demo</span>
          </label>
        </div>
      </div>
    </motion.div>
  );
}

// Wrap in Suspense for useSearchParams
export default function FilterBar() {
  return (
    <Suspense fallback={<div className="h-20 bg-slate-100 rounded-[2rem] animate-pulse"></div>}>
      <FilterBarContent />
    </Suspense>
  );
}
