'use client';

import { useState, FormEvent, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { motion, useInView, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import { MapPin, Brain, CreditCard, Search, CalendarCheck, Car, ArrowRight, Sparkles, Shield, Clock, Navigation, Locate, AlertCircle } from 'lucide-react';
import { getNearbyParkings, NearbyParking } from '@/app/actions/parking';
import { Geolocation } from '@capacitor/geolocation';

function AnimatedCounter({ target, suffix = '' }: { target: number; suffix?: string }) {
  const [count, setCount] = useState(0);
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true });

  useEffect(() => {
    if (!isInView) return;
    let start = 0;
    const duration = 2000;
    const increment = target / (duration / 16);
    const timer = setInterval(() => {
      start += increment;
      if (start >= target) {
        setCount(target);
        clearInterval(timer);
      } else {
        setCount(Math.floor(start));
      }
    }, 16);
    return () => clearInterval(timer);
  }, [isInView, target]);

  return <span ref={ref}>{count.toLocaleString()}{suffix}</span>;
}

export default function LandingPage() {
  const router = useRouter();
  const [address, setAddress] = useState('');
  const [nearbyParkings, setNearbyParkings] = useState<NearbyParking[]>([]);
  const [isLocating, setIsLocating] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  
  const resultsRef = useRef<HTMLDivElement>(null);

  const handleSearch = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (address.trim()) {
      router.push(`/explore?q=${encodeURIComponent(address)}`);
    }
  };

  const handleNearbySearch = async () => {
    setIsLocating(true);
    setSearchError(null);

    try {
        // Use Capacitor Geolocation Plugin for robust mobile support
        const position = await Geolocation.getCurrentPosition({
            enableHighAccuracy: true,
            timeout: 10000
        });

        const { latitude, longitude } = position.coords;
        const res = await getNearbyParkings(latitude, longitude);
        
        if (res.success && res.data) {
          setNearbyParkings(res.data);
          // Scroll to results
          setTimeout(() => {
            resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }, 100);
        } else {
          setSearchError(res.error || 'Failed to find nearby parking');
        }
    } catch (error: any) {
        let msg = 'Permission denied or location unavailable';
        // Capacitor error handling
        if (error.message?.includes('denied')) msg = 'Location access denied. Please allow location in your phone app settings.';
        else if (error.message?.includes('unavailable')) msg = 'Position unavailable. Make sure your device GPS is turned on.';
        else if (error.message?.includes('timeout')) msg = 'Location request timed out. Please try again.';
        
        setSearchError(msg);
    } finally {
        setIsLocating(false);
    }
  };

  const getDirections = (lat: number, lng: number) => {
    // For mobile devices, google.navigation:q=... is the most direct way to open Maps
    const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
    if (isMobile) {
      window.location.href = `google.navigation:q=${lat},${lng}`;
    } else {
      window.open(`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`, '_blank');
    }
  };

  const fadeUp: any = {
    hidden: { opacity: 0, y: 40 },
    visible: (i: number) => ({
      opacity: 1, y: 0,
      transition: { delay: i * 0.1, duration: 0.6, ease: [0.22, 1, 0.36, 1] }
    })
  };

  const features = [
    {
      icon: MapPin,
      title: 'Real-time Tracking',
      description: 'Live availability updates across thousands of parking spots in your city.',
      color: 'from-blue-500 to-cyan-400',
      bg: 'bg-blue-50',
      iconColor: 'text-blue-600'
    },
    {
      icon: Brain,
      title: 'Predictive AI',
      description: 'Smart algorithms predict availability so you can plan ahead with confidence.',
      color: 'from-violet-500 to-purple-400',
      bg: 'bg-violet-50',
      iconColor: 'text-violet-600'
    },
    {
      icon: CreditCard,
      title: 'Seamless Payments',
      description: 'Pay instantly with integrated payment options. No cash, no hassle.',
      color: 'from-emerald-500 to-teal-400',
      bg: 'bg-emerald-50',
      iconColor: 'text-emerald-600'
    }
  ];

  const steps = [
    {
      icon: Search,
      step: '01',
      title: 'Search',
      description: 'Enter your destination or use GPS to find nearby parking areas.',
    },
    {
      icon: CalendarCheck,
      step: '02',
      title: 'Reserve',
      description: 'Pick a spot, choose your duration, and reserve it instantly.',
    },
    {
      icon: Car,
      step: '03',
      title: 'Park',
      description: 'Navigate to your spot and enjoy stress-free parking.',
    }
  ];

  return (
    <main className="min-h-screen bg-white overflow-hidden selection:bg-blue-100">
      {/* Animated Background */}
      <div className="fixed inset-0 pointer-events-none -z-10 overflow-hidden">
        <motion.div
          animate={{ x: [0, 80, 0], y: [0, -50, 0], scale: [1, 1.1, 1] }}
          transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
          className="absolute -top-32 -left-32 w-[600px] h-[600px] bg-gradient-to-br from-blue-100/60 to-cyan-50/40 rounded-full blur-3xl"
        />
        <motion.div
          animate={{ x: [0, -60, 0], y: [0, 80, 0], scale: [1, 1.15, 1] }}
          transition={{ duration: 22, repeat: Infinity, ease: "easeInOut" }}
          className="absolute top-1/3 -right-32 w-[500px] h-[500px] bg-gradient-to-br from-violet-100/40 to-purple-50/30 rounded-full blur-3xl"
        />
        <motion.div
          animate={{ x: [0, 40, 0], y: [0, -40, 0] }}
          transition={{ duration: 15, repeat: Infinity, ease: "easeInOut" }}
          className="absolute -bottom-32 left-1/3 w-[400px] h-[400px] bg-gradient-to-br from-emerald-100/40 to-teal-50/30 rounded-full blur-3xl"
        />
      </div>

      <Navbar />

      {/* ─── HERO SECTION ─── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-20 lg:pt-16 lg:pb-32">
        <div className="text-center max-w-4xl mx-auto">

          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-black text-slate-900 leading-[0.95] tracking-tight mb-8"
          >
            Parking Made{' '}
            <span className="relative inline-block">
              <span className="bg-clip-text text-transparent bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600">
                Effortless
              </span>
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ delay: 0.8, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                className="absolute -bottom-2 left-0 w-full h-1.5 bg-gradient-to-r from-blue-600 to-violet-600 rounded-full origin-left"
              />
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.6 }}
            className="text-lg md:text-xl text-slate-500 font-medium max-w-2xl mx-auto mb-12 leading-relaxed"
          >
            Find, track, and reserve live parking spots in seconds.
            No more driving in circles — just park and go.
          </motion.p>

          {/* Search Bar */}
          <motion.form
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.45, duration: 0.6 }}
            onSubmit={handleSearch}
            className="max-w-xl mx-auto mb-8"
          >
            <div className="relative group">
              <div className="absolute -inset-1 bg-gradient-to-r from-blue-600/20 via-indigo-600/20 to-violet-600/20 rounded-2xl blur-lg opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
              <div className="relative flex items-center bg-white border border-slate-200 rounded-2xl shadow-lg shadow-slate-200/50 overflow-hidden">
                <MapPin className="w-5 h-5 text-slate-400 ml-5 shrink-0" />
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Search a mall, street, or landmark..."
                  className="flex-1 px-4 py-4.5 bg-transparent outline-none text-slate-800 font-medium placeholder:text-slate-400"
                />
                <button
                  type="submit"
                  className="m-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold rounded-xl hover:from-blue-700 hover:to-indigo-700 transition-all shadow-lg shadow-blue-600/25 hover:shadow-blue-600/40 active:scale-95"
                >
                  Search
                </button>
              </div>
            </div>
          </motion.form>

          {/* CTA Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6, duration: 0.6 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4"
          >
            <button
              onClick={handleNearbySearch}
              disabled={isLocating}
              className="group flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold rounded-2xl shadow-xl shadow-blue-600/25 hover:shadow-blue-600/40 hover:from-blue-700 hover:to-indigo-700 transition-all active:scale-95 disabled:opacity-70"
            >
              {isLocating ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <Locate className="w-5 h-5" />
              )}
              {isLocating ? 'Locating...' : 'Find Parking Near Me'}
            </button>
            <Link
              href="/login"
              id="hero-sign-in"
              className="group flex items-center gap-2 px-8 py-4 bg-white border-2 border-slate-200 text-slate-700 font-bold rounded-2xl hover:border-blue-300 hover:text-blue-700 hover:bg-blue-50/50 transition-all active:scale-95"
            >
              <Shield className="w-5 h-5" />
              Sign In
            </Link>
          </motion.div>
        </div>
      </section>

      {/* ─── NEARBY RESULTS ─── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 scroll-mt-24">
        {/* State Display (Error/Locating) */}
        <AnimatePresence>
            {(isLocating || searchError || (nearbyParkings.length > 0)) && (
                <motion.div 
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="py-12"
                >
                    {isLocating && (
                        <div className="flex flex-col items-center gap-4 py-12">
                            <div className="w-10 h-10 border-4 border-blue-100 border-t-blue-600 rounded-full animate-spin" />
                            <p className="text-slate-500 font-bold animate-pulse">Scanning for nearby spots...</p>
                        </div>
                    )}

                    {searchError && (
                        <div className="max-w-md mx-auto p-6 bg-rose-50 border border-rose-100 rounded-3xl text-center">
                            <div className="w-12 h-12 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mx-auto mb-4">
                                <AlertCircle size={24} />
                            </div>
                            <h3 className="text-rose-900 font-black mb-1">Search Interrupted</h3>
                            <p className="text-rose-600 font-bold text-sm mb-6">{searchError}</p>
                            <div className="flex flex-col gap-2">
                                <button 
                                    onClick={handleNearbySearch}
                                    className="w-full px-6 py-3 bg-rose-600 text-white font-bold rounded-xl text-xs hover:bg-rose-700 transition-colors shadow-lg shadow-rose-600/20"
                                >
                                    Try Again
                                </button>
                                <button 
                                    onClick={() => {
                                        setNearbyParkings([]);
                                        setSearchError(null);
                                    }}
                                    className="w-full px-6 py-3 bg-white border border-rose-200 text-rose-600 font-bold rounded-xl text-xs hover:bg-rose-50 transition-colors"
                                >
                                    Back to Home Page
                                </button>
                            </div>
                        </div>
                    )}

                    {nearbyParkings.length > 0 && (
                        <div ref={resultsRef}>
                            <div className="flex items-center justify-between mb-8">
                                <div>
                                    <h2 className="text-3xl font-black text-slate-900 tracking-tight">Nearest Parking Spots</h2>
                                    <p className="text-slate-500 font-medium italic">Handpicked based on your current location</p>
                                </div>
                                <button 
                                    onClick={() => {
                                        setNearbyParkings([]);
                                        setSearchError(null);
                                    }}
                                    className="flex items-center gap-2 px-4 py-2 bg-slate-50 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-xl font-bold text-xs transition-all border border-slate-100"
                                >
                                    <ArrowRight className="w-4 h-4 rotate-180" />
                                    Back to Home
                                </button>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                                {nearbyParkings.map((lot, i) => (
                                    <motion.div
                                        key={lot.id}
                                        initial={{ opacity: 0, y: 20 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ delay: i * 0.1 }}
                                        className="bg-white rounded-3xl border border-slate-100 p-6 shadow-xl shadow-slate-200/50 flex flex-col group"
                                    >
                                        <div className="flex justify-between items-start mb-4">
                                            <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-600 group-hover:scale-110 transition-transform">
                                                <Car size={24} />
                                            </div>
                                            <span className="px-3 py-1 bg-emerald-50 text-emerald-600 text-[10px] font-black uppercase tracking-widest rounded-lg border border-emerald-100">
                                                {lot.distance.toFixed(1)} km away
                                            </span>
                                        </div>
                                        
                                        <h3 className="text-lg font-black text-slate-900 mb-1 line-clamp-1">{lot.name}</h3>
                                        <p className="text-xs text-slate-400 font-medium mb-4 flex items-center gap-1">
                                            <MapPin size={12} className="text-blue-500" />
                                            {lot.location}
                                        </p>

                                        <div className="mt-auto space-y-3">
                                            <div className="flex items-center justify-between text-sm py-3 border-t border-slate-50">
                                                <span className="text-slate-400 font-bold uppercase text-[10px] tracking-wider">Rate</span>
                                                <span className="text-slate-900 font-black">₹{lot.carRate}/hr</span>
                                            </div>
                                            
                                            <div className="grid grid-cols-2 gap-2">
                                                <button 
                                                    onClick={() => getDirections(lot.latitude, lot.longitude)}
                                                    className="flex items-center justify-center gap-2 py-3 bg-slate-50 text-slate-600 rounded-xl font-bold text-xs hover:bg-slate-100 transition-colors"
                                                >
                                                    <Navigation size={14} />
                                                    Dirs
                                                </button>
                                                <Link 
                                                    href="/login"
                                                    className="flex items-center justify-center gap-2 py-3 bg-blue-600 text-white rounded-xl font-bold text-xs hover:bg-blue-700 transition-colors shadow-lg shadow-blue-600/20"
                                                >
                                                    <CalendarCheck size={14} />
                                                    Book
                                                </Link>
                                            </div>
                                        </div>
                                    </motion.div>
                                ))}
                            </div>
                        </div>
                    )}
                </motion.div>
            )}
        </AnimatePresence>
      </section>

      {/* ─── STATS BAR ─── */}
      <section className="relative border-y border-slate-100 bg-slate-50/50">
        <div className="max-w-5xl mx-auto px-4 py-12 grid grid-cols-2 md:grid-cols-4 gap-8">
          {[
            { value: 5000, suffix: '+', label: 'Spots Tracked' },
            { value: 50, suffix: '+', label: 'Parking Areas' },
            { value: 99, suffix: '%', label: 'Uptime' },
            { value: 10, suffix: 'K+', label: 'Happy Drivers' }
          ].map((stat, i) => (
            <motion.div
              key={i}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              custom={i}
              variants={fadeUp}
              className="text-center"
            >
              <div className="text-3xl md:text-4xl font-black text-slate-900">
                <AnimatedCounter target={stat.value} suffix={stat.suffix} />
              </div>
              <div className="text-sm font-semibold text-slate-400 mt-1 uppercase tracking-wider">{stat.label}</div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ─── FEATURES SECTION ─── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 lg:py-32">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-100px" }}
          className="text-center mb-16"
        >
          <motion.div custom={0} variants={fadeUp} className="inline-flex items-center gap-2 px-4 py-2 bg-violet-50 border border-violet-100 rounded-full mb-6">
            <span className="text-sm font-semibold text-violet-700">Why ParkNet?</span>
          </motion.div>
          <motion.h2 custom={1} variants={fadeUp} className="text-4xl md:text-5xl font-black text-slate-900 mb-4">
            Everything You Need to{' '}
            <span className="bg-clip-text text-transparent bg-gradient-to-r from-violet-600 to-purple-600">Park Smart</span>
          </motion.h2>
          <motion.p custom={2} variants={fadeUp} className="text-lg text-slate-500 max-w-2xl mx-auto">
            Our platform combines real-time data, AI predictions, and seamless payments into one beautiful experience.
          </motion.p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {features.map((feature, i) => (
            <motion.div
              key={i}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-50px" }}
              custom={i}
              variants={fadeUp}
              whileHover={{ y: -8 }}
              className="group relative bg-white rounded-3xl border border-slate-100 p-8 shadow-sm hover:shadow-xl hover:shadow-slate-200/50 transition-all duration-500"
            >
              <div className="absolute inset-0 bg-gradient-to-br from-white to-slate-50 rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity" />
              <div className="relative z-10">
                <div className={`w-14 h-14 ${feature.bg} rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300`}>
                  <feature.icon className={`w-7 h-7 ${feature.iconColor}`} />
                </div>
                <h3 className="text-xl font-bold text-slate-900 mb-3">{feature.title}</h3>
                <p className="text-slate-500 leading-relaxed">{feature.description}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ─── HOW IT WORKS ─── */}
      <section id="how-it-works" className="relative bg-slate-900 overflow-hidden">
        {/* Background decoration */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl" />
          <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-violet-600/10 rounded-full blur-3xl" />
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 lg:py-32 relative z-10">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} className="text-center mb-16">
            <motion.div custom={0} variants={fadeUp} className="inline-flex items-center gap-2 px-4 py-2 bg-white/10 border border-white/10 rounded-full mb-6 backdrop-blur-sm">
              <Clock className="w-4 h-4 text-blue-400" />
              <span className="text-sm font-semibold text-blue-300">3 Simple Steps</span>
            </motion.div>
            <motion.h2 custom={1} variants={fadeUp} className="text-4xl md:text-5xl font-black text-white mb-4">
              How It Works
            </motion.h2>
            <motion.p custom={2} variants={fadeUp} className="text-lg text-slate-400 max-w-xl mx-auto">
              From searching to parking, we make every step seamless.
            </motion.p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {steps.map((step, i) => (
              <motion.div
                key={i}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, margin: "-50px" }}
                custom={i}
                variants={fadeUp}
                whileHover={{ y: -6 }}
                className="group relative bg-white/5 backdrop-blur-sm border border-white/10 rounded-3xl p-8 hover:bg-white/10 transition-all duration-500"
              >
                <div className="flex items-center gap-4 mb-6">
                  <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-500/25">
                    <step.icon className="w-6 h-6 text-white" />
                  </div>
                  <span className="text-5xl font-black text-white/10 group-hover:text-white/20 transition-colors">{step.step}</span>
                </div>
                <h3 className="text-xl font-bold text-white mb-3">{step.title}</h3>
                <p className="text-slate-400 leading-relaxed">{step.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── CTA SECTION ─── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 lg:py-32">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-100px" }}
          className="relative overflow-hidden bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-700 rounded-[2rem] p-12 md:p-16 text-center shadow-2xl"
        >
          {/* Decorative elements */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/10 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2" />

          <div className="relative z-10">
            <motion.h2 custom={0} variants={fadeUp} className="text-4xl md:text-5xl font-black text-white mb-4">
              Start Parking Smarter
            </motion.h2>
            <motion.p custom={1} variants={fadeUp} className="text-lg text-blue-100 max-w-xl mx-auto mb-10">
              Join thousands of drivers who save time and stress every day with ParkNet.
            </motion.p>
            <motion.div custom={2} variants={fadeUp} className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                href="/login"
                className="group flex items-center gap-2 px-8 py-4 bg-white text-indigo-700 font-bold rounded-2xl shadow-xl hover:bg-blue-50 transition-all active:scale-95"
              >
                Get Started Free
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </Link>
              <Link
                href="/login"
                id="cta-sign-in"
                className="flex items-center gap-2 px-8 py-4 bg-white/15 backdrop-blur-sm border border-white/25 text-white font-bold rounded-2xl hover:bg-white/25 transition-all active:scale-95"
              >
                <Shield className="w-5 h-5" />
                Sign In
              </Link>
            </motion.div>
          </div>
        </motion.div>
      </section>

      {/* ─── FOOTER ─── */}
      <footer className="border-t border-slate-100 bg-slate-50/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div>
              <h3 className="text-lg font-black text-slate-900 tracking-tight">ParkNet</h3>
              <p className="text-sm text-slate-400 mt-1">Smart Parking for a Smarter City</p>
            </div>
            <div className="flex items-center gap-6 text-sm text-slate-400">
              <Link href="/explore" className="hover:text-slate-700 transition-colors font-medium">Explore</Link>
              <Link href="/pay" className="hover:text-slate-700 transition-colors font-medium">Pay</Link>
              <Link href="/login" className="hover:text-slate-700 transition-colors font-medium">Sign In</Link>
            </div>
            <p className="text-xs text-slate-400">&copy; 2026 ParkNet Inc. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </main>
  );
}
