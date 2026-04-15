import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Clock, MapPin, IndianRupee, Car, Bike, CheckCircle2, Calendar, CreditCard, Smartphone, AlertCircle, ShieldCheck, Zap } from 'lucide-react';
import { createBooking, verifyPayment } from '@/app/actions/booking';
import { useRouter } from 'next/navigation';
import { formatPlate, isValidPlate, cleanPlate } from '@/lib/plate-utils';
import Script from 'next/script';

declare global {
  interface Window {
    Razorpay: any;
  }
}

interface BookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  parking: any | null;
}

export default function CustomerBookingModal({ isOpen, onClose, parking }: BookingModalProps) {
  const router = useRouter();
  const [vehicle, setVehicle] = useState('');
  const [vehicleType, setVehicleType] = useState<'CAR' | 'BIKE'>('CAR');
  const [duration, setDuration] = useState(1);
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');
  const [upiId, setUpiId] = useState('');



  if (!isOpen || !parking) return null;

  const rate = vehicleType === 'BIKE' ? (parking.bikeRate || parking.pricePerHour * 0.5 || 10) : (parking.carRate || parking.pricePerHour || 20);
  

  const totalCharge = Math.ceil(rate * duration);
  const advancePayment = Math.ceil(totalCharge * 0.5);

  const handleBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!vehicle.trim()) {
      setErrorMsg('Please enter a vehicle plate number');
      setStatus('error');
      return;
    }

    if (!isValidPlate(vehicle)) {
      setErrorMsg('Please enter a valid license plate number (e.g., KA-01-AB-1234)');
      setStatus('error');
      return;
    }

    if (!upiId.trim()) {
      setErrorMsg('Please enter your UPI ID');
      setStatus('error');
      return;
    }

    try {
      setStatus('loading');
      
      // 1. Create the booking entry
      const res = await createBooking(parking.id, cleanPlate(vehicle), duration, vehicleType);
      
      if (!res.success || !res.data) {
        throw new Error(res.error || 'Failed to create booking');
      }

      const booking = res.data;

      // 2. Mock Payment Logic
      if (upiId === 'success@test') {
        const verifyRes = await verifyPayment(
          booking.id,
          'MOCK_PAYMENT_ID',
          'MOCK_ORDER_ID',
          'MOCK_SUCCESS_SIGNATURE'
        );

        if (verifyRes.success) {
          setStatus('success');
          setTimeout(() => {
            onClose();
            setStatus('idle');
            setVehicle('');
            setUpiId('');
            router.refresh();
          }, 2000);
        } else {
          throw new Error('Mock payment verification failed');
        }
      } else {
        throw new Error('Payment failed. Use success@test for testing.');
      }

    } catch (e: any) {
      console.error('Booking/Payment error:', e);
      setStatus('error');
      setErrorMsg(e.message || 'An unexpected error occurred. Please try again.');
    }
  };

  return (
    <>
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />
      <AnimatePresence>
        {isOpen && parking && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 perspective-1000">
          <motion.div 
            initial={{ opacity: 0, backdropFilter: "blur(0px)" }} 
            animate={{ opacity: 1, backdropFilter: "blur(8px)" }} 
            exit={{ opacity: 0, backdropFilter: "blur(0px)" }} 
            onClick={onClose} 
            className="absolute inset-0 bg-slate-900/50" 
          />
          <motion.div 
            initial={{ opacity: 0, y: "100%", scale: 0.9, rotateX: 10 }} 
            animate={{ opacity: 1, y: 0, scale: 1, rotateX: 0 }} 
            exit={{ opacity: 0, y: "100%", scale: 0.9, rotateX: -10 }} 
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            className="relative w-full max-w-md bg-white sm:rounded-[2.5rem] rounded-t-[2.5rem] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
          >
            {/* Header */}
            <div className="bg-slate-900 p-8 text-white relative overflow-hidden shrink-0">
              <div className="absolute top-[-50%] right-[-20%] w-64 h-64 bg-emerald-500/20 rounded-full blur-3xl pointer-events-none" />
              <div className="absolute bottom-[-20%] left-[-10%] w-40 h-40 bg-teal-500/20 rounded-full blur-2xl pointer-events-none" />
              
              <div className="flex justify-between items-start relative z-10">
                <div className="pr-8">
                  <motion.div initial={{ y: -10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.1 }}>
                    <h2 className="text-3xl font-black mb-2 tracking-tight leading-none text-transparent bg-clip-text bg-gradient-to-r from-white to-slate-300">{parking.name}</h2>
                  </motion.div>
                  <motion.div initial={{ x: -10, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.2 }} className="flex items-center gap-2 text-slate-400 font-medium text-sm">
                    <MapPin className="w-4 h-4 text-emerald-400" />
                    <span>{parking.location}</span>
                  </motion.div>
                </div>
              </div>
              
              <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.3, type: 'spring' }} className="mt-4 inline-flex items-center gap-2 px-3 py-1 bg-emerald-500/10 backdrop-blur-md rounded-full text-xs font-bold text-emerald-300 border border-emerald-500/20 shadow-inner">
                <ShieldCheck className="w-3.5 h-3.5" />
                SECURE CHECKOUT
              </motion.div>
              
              <button onClick={onClose} className="absolute top-6 right-6 p-2 text-slate-400 hover:text-white hover:bg-white/10 rounded-full transition-colors z-20">
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="overflow-y-auto flex-1 p-6 sm:p-8 custom-scrollbar">
              {status === 'success' ? (
                <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="py-16 flex flex-col items-center text-center">
                   <motion.div 
                     initial={{ scale: 0 }} 
                     animate={{ scale: 1, rotate: [0, 10, -10, 0] }} 
                     transition={{ type: "spring", damping: 12 }}
                     className="w-24 h-24 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-full flex items-center justify-center mb-8 shadow-xl shadow-emerald-500/30"
                   >
                     <CheckCircle2 className="w-12 h-12 text-white" />
                   </motion.div>
                   <h3 className="text-3xl font-black text-slate-900 mb-3 tracking-tight">Spot Secured!</h3>
                   <p className="text-slate-500 font-medium text-lg leading-relaxed">Your parking at {parking.name} has been reserved successfully.</p>
                </motion.div>
              ) : (
                <form onSubmit={handleBooking} className="space-y-8">
                  {status === 'error' && (
                    <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="p-4 bg-rose-50 text-rose-600 border border-rose-200 rounded-2xl flex items-start gap-3">
                      <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                      <p className="text-sm font-bold">{errorMsg}</p>
                    </motion.div>
                  )}

                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-slate-50 rounded-3xl p-5 border border-slate-100 flex flex-col justify-center relative overflow-hidden group">
                        <div className="absolute top-0 right-0 p-3 opacity-10 group-hover:opacity-20 transition-opacity">
                            <Clock className="w-12 h-12 text-slate-900" />
                        </div>
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1 relative z-10">Hourly Rate</p>
                        <p className="text-2xl font-black text-slate-900 flex items-baseline gap-1 relative z-10">
                            ₹{rate}<span className="text-sm font-bold text-slate-400">/hr</span>
                        </p>
                    </div>
                    <div className="bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-100/50 rounded-3xl p-5 flex flex-col justify-center relative shadow-inner">
                        <p className="text-xs font-bold text-emerald-600/80 uppercase tracking-widest mb-1">Advance (50%)</p>
                        <p className="text-2xl font-black text-emerald-700">₹{advancePayment}</p>
                    </div>
                  </div>

                  <div className="space-y-8">
                    {/* Vehicle Type Selector */}
                    <div>
                        <label className="text-sm font-black text-slate-900 mb-3 block">Vehicle Type</label>
                        <div className="grid grid-cols-2 gap-3 p-1 bg-slate-100 rounded-2xl">
                            <button
                                type="button"
                                onClick={() => setVehicleType('CAR')}
                                className={`flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-sm transition-all duration-300 ${
                                    vehicleType === 'CAR' 
                                    ? 'bg-white text-slate-900 shadow-sm' 
                                    : 'text-slate-500 hover:text-slate-700 hover:bg-slate-200/50'
                                }`}
                            >
                                <Car className={`w-5 h-5 ${vehicleType === 'CAR' ? 'text-emerald-500' : 'text-slate-400'}`} />
                                Car
                            </button>
                            <button
                                type="button"
                                onClick={() => setVehicleType('BIKE')}
                                className={`flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-sm transition-all duration-300 ${
                                    vehicleType === 'BIKE' 
                                    ? 'bg-white text-slate-900 shadow-sm' 
                                    : 'text-slate-500 hover:text-slate-700 hover:bg-slate-200/50'
                                }`}
                            >
                                <Bike className={`w-5 h-5 ${vehicleType === 'BIKE' ? 'text-emerald-500' : 'text-slate-400'}`} />
                                Bike
                            </button>
                        </div>
                    </div>

                    <div>
                      <label className="text-sm font-black text-slate-900 mb-3 block">License Plate</label>
                      <div className="relative group">
                        <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none text-slate-400 group-focus-within:text-emerald-500 transition-colors">
                            {vehicleType === 'CAR' ? <Car className="w-5 h-5" /> : <Bike className="w-5 h-5" />}
                        </div>
                        <input 
                          type="text" 
                          value={vehicle} 
                          onChange={(e) => setVehicle(formatPlate(e.target.value))} 
                          placeholder="MH-12-AB-1234" 
                          maxLength={13}
                          className={`w-full pl-14 pr-5 py-4 bg-slate-50 rounded-2xl focus:bg-white border-2 focus:ring-4 focus:ring-emerald-500/10 outline-none transition-all font-mono text-xl font-bold text-slate-900 placeholder:text-slate-300 tracking-wider ${
                            vehicle && !isValidPlate(vehicle) ? 'border-rose-300 focus:border-rose-400 bg-rose-50/30 text-rose-900' : 'border-slate-100 focus:border-emerald-500'
                          }`} 
                        />
                      </div>
                      {vehicle && !isValidPlate(vehicle) && (
                        <motion.p initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} className="text-xs text-rose-500 font-bold mt-2 pl-2 flex items-center gap-1.5">
                          <AlertCircle size={12} />
                          Format expected: AA-00-AA-0000
                        </motion.p>
                      )}
                    </div>

                    <div>
                        <div className="flex items-center justify-between mb-3">
                            <label className="text-sm font-black text-slate-900">Duration</label>
                            <div className="bg-slate-900 text-white px-3 py-1 rounded-lg text-sm font-bold flex items-center gap-1.5 shadow-md">
                                <Clock className="w-3.5 h-3.5 text-emerald-400" />
                                {duration} Hour{duration > 1 ? 's' : ''}
                            </div>
                        </div>
                        <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 flex items-center gap-4">
                            <button 
                              type="button"
                              onClick={() => setDuration(Math.max(1, duration - 1))}
                              className="w-12 h-12 shrink-0 flex items-center justify-center bg-white border border-slate-200 rounded-xl text-slate-600 hover:text-emerald-600 hover:border-emerald-300 transition-all shadow-sm active:scale-95 disabled:opacity-50"
                              disabled={duration <= 1}
                            >
                                <span className="text-2xl font-light mb-1">-</span>
                            </button>
                            <input 
                                type="range" 
                                min="1" 
                                max="24" 
                                value={duration} 
                                onChange={(e) => setDuration(parseInt(e.target.value))}
                                className="flex-1 h-3 bg-slate-200 rounded-full appearance-none cursor-pointer accent-emerald-500 hover:accent-emerald-400 transition-all"
                            />
                            <button 
                              type="button"
                              onClick={() => setDuration(Math.min(24, duration + 1))}
                              className="w-12 h-12 shrink-0 flex items-center justify-center bg-white border border-slate-200 rounded-xl text-slate-600 hover:text-emerald-600 hover:border-emerald-300 transition-all shadow-sm active:scale-95 disabled:opacity-50"
                              disabled={duration >= 24}
                            >
                                <span className="text-2xl font-light mb-1">+</span>
                            </button>
                        </div>
                    </div>

                    <div className="space-y-1.5 p-4 bg-emerald-50/50 border border-emerald-100 rounded-2xl">
                      <label className="text-xs font-black text-emerald-800 uppercase tracking-widest flex items-center gap-2">
                        <Smartphone className="w-4 h-4" />
                        Enter UPI ID (Test Mode)
                      </label>
                      <input 
                        type="text" 
                        value={upiId} 
                        onChange={(e) => setUpiId(e.target.value)} 
                        placeholder="success@test" 
                        className="w-full px-4 py-3 bg-white border border-emerald-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all font-bold text-slate-800" 
                      />
                      <p className="text-[10px] text-emerald-600 font-bold italic">
                        Use <span className="underline select-all cursor-pointer">success@test</span> for instant confirmation
                      </p>
                    </div>
                  </div>

                  <div className="pt-6 mt-6 border-t border-slate-100">
                    <div className="flex items-end justify-between mb-6">
                        <div>
                            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Total Payable Now</p>
                            <div className="flex items-baseline gap-1">
                                <span className="text-emerald-500 font-bold text-xl">₹</span>
                                <span className="text-4xl font-black text-slate-900 tracking-tight">{advancePayment}</span>
                            </div>
                        </div>
                        <div className="text-right">
                           <p className="text-xs font-bold text-slate-400 mb-1">Total Value</p>
                           <p className="text-sm font-bold text-slate-300 line-through">₹{totalCharge}</p>
                        </div>
                    </div>
                    
                    <button 
                      type="submit" 
                      disabled={status === 'loading' || !isValidPlate(vehicle)} 
                      className="group relative w-full overflow-hidden bg-slate-900 hover:bg-slate-800 text-white font-black text-lg py-5 rounded-2xl shadow-xl shadow-slate-900/20 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 flex items-center justify-center gap-2"
                    >
                      {status === 'loading' ? (
                          <div className="flex items-center gap-3">
                              <div className="w-5 h-5 border-3 border-white/30 border-t-white rounded-full animate-spin" />
                              <span>Processing...</span>
                          </div>
                      ) : (
                        <>
                            <span>Complete Reservation</span>
                            <motion.span 
                              className="inline-block transition-transform duration-300 group-hover:translate-x-1"
                            >
                              →
                            </motion.span>
                        </>
                      )}
                      {/* Glossy overlay effect */}
                      <div className="absolute inset-0 bg-gradient-to-tr from-white/0 via-white/10 to-white/0 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                    </button>
                  </div>
                </form>
              )}
            </div>
          </motion.div>
        </div>
        )}
      </AnimatePresence>
    </>
  );
}
