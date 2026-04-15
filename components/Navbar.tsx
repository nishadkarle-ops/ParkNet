'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { LogIn } from 'lucide-react';

export default function Navbar() {
  return (
    <nav className="w-full py-6 px-4 sm:px-6 lg:px-8 flex justify-center items-center">
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white/70 backdrop-blur-xl border border-slate-100 px-4 sm:px-8 py-3 rounded-full flex items-center gap-4 sm:gap-8 shadow-sm"
      >
        <Link 
          href="/" 
          className="text-xs font-black uppercase tracking-[0.2em] text-blue-600 hover:text-blue-700 transition-colors"
        >
          Home
        </Link>
        <div className="w-1 h-1 bg-slate-200 rounded-full"></div>
        <Link 
          href="/explore" 
          className="text-xs font-black uppercase tracking-[0.2em] text-slate-400 hover:text-slate-800 transition-colors"
        >
          Explore
        </Link>
        <div className="w-1 h-1 bg-slate-200 rounded-full"></div>
        <Link 
          href="/explore?nearby=true" 
          className="text-xs font-black uppercase tracking-[0.2em] text-slate-400 hover:text-slate-800 transition-colors"
        >
          Near Me
        </Link>
        <div className="w-1 h-1 bg-slate-200 rounded-full hidden sm:block"></div>
        <Link 
          href="#how-it-works" 
          className="text-xs font-black uppercase tracking-[0.2em] text-slate-400 hover:text-slate-800 transition-colors hidden sm:block"
        >
          About
        </Link>
        <div className="w-1 h-1 bg-slate-200 rounded-full hidden sm:block"></div>
        <Link 
          href="/pay" 
          className="text-xs font-black uppercase tracking-[0.2em] text-emerald-600 hover:text-emerald-700 transition-colors hidden sm:block"
        >
          Pay
        </Link>
        <div className="w-px h-5 bg-slate-200 ml-1"></div>
        <Link 
          href="/login"
          id="nav-sign-in"
          className="flex items-center gap-1.5 px-4 py-1.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-xs font-bold uppercase tracking-wider rounded-full hover:from-blue-700 hover:to-indigo-700 transition-all shadow-md shadow-blue-600/20 hover:shadow-blue-600/30 active:scale-95"
        >
          <LogIn className="w-3.5 h-3.5" />
          Sign In
        </Link>
      </motion.div>
    </nav>
  );
}
