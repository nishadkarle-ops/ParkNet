import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Clock, MapPin, IndianRupee, Car, Bike, CheckCircle2, Calendar } from 'lucide-react';
import { createBooking, verifyPayment } from '@/app/actions/booking';
import { useRouter } from 'next/navigation';
import { CreditCard, Smartphone } from 'lucide-react';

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

    if (!upiId.trim()) {
      setErrorMsg('Please enter your UPI ID');
      setStatus('error');
      return;
    }

    try {
      setStatus('loading');
      
      // 1. Create the booking entry (Status: PENDING)
      const res = await createBooking(parking.id, vehicle.toUpperCase(), duration, vehicleType);
      
      if (!res.success || !res.data) {
        throw new Error(res.error || 'Failed to create booking');
      }

      const booking = res.data;

      // 2. Mock Payment Logic
      if (upiId === 'success@test') {
        // Simulate a successful payment verification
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
        // Fail for any other UPI ID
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
      <AnimatePresence>
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" />
          <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden">
            <div className="bg-gradient-to-br from-emerald-500 to-teal-600 p-6 text-white relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2" />
              
              <div className="flex justify-between items-start relative z-10">
                <div>
                  <h2 className="text-2xl font-black mb-1">{parking.name}</h2>
                  <div className="flex items-center gap-1.5 text-emerald-100 font-medium text-sm">
                    <MapPin className="w-4 h-4" />
                    <span>{parking.location}</span>
                  </div>
                </div>
              </div>
              
              <div className="mt-2 inline-flex items-center gap-1.5 px-2 py-0.5 bg-white/20 backdrop-blur-md rounded text-[10px] font-bold text-white border border-white/20">
                <span className="w-1.5 h-1.5 bg-yellow-400 rounded-full animate-pulse" />
                TEST PAYMENT ACTIVE
              </div>
              
              <button onClick={onClose} className="absolute top-4 right-4 p-2 text-emerald-100 hover:text-white hover:bg-white/20 rounded-full transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6">
              {status === 'success' ? (
                <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="py-12 flex flex-col items-center text-center">
                  <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mb-6">
                    <CheckCircle2 className="w-10 h-10 text-emerald-600" />
                  </div>
                  <h3 className="text-2xl font-black text-slate-900 mb-2">Booking Confirmed!</h3>
                  <p className="text-slate-500 font-medium">Your parking spot has been reserved successfully.</p>
                </motion.div>
              ) : (
                <form onSubmit={handleBooking} className="space-y-5">
                  {status === 'error' && (
                    <div className="p-3 bg-red-50 text-red-600 border border-red-200 rounded-xl text-sm font-medium text-center">
                      {errorMsg}
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3">
                        <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Rate</p>
                        <p className="text-base font-black text-slate-900 flex items-baseline gap-1">
                            ₹{rate}<span className="text-xs font-medium text-slate-500">/hr</span>
                        </p>
                    </div>
                    <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-3">
                        <p className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider mb-1">Advance (50%)</p>
                        <p className="text-base font-black text-emerald-600">₹{advancePayment}</p>
                    </div>
                  </div>

                   <div className="space-y-4">
                    {/* Vehicle Type Selector */}
                    <div className="grid grid-cols-2 gap-3">
                        <button
                            type="button"
                            onClick={() => setVehicleType('CAR')}
                            className={`flex flex-col items-center gap-2 p-3 rounded-2xl border-2 transition-all ${
                                vehicleType === 'CAR' 
                                ? 'bg-emerald-50 border-emerald-500 text-emerald-700 shadow-md shadow-emerald-500/10' 
                                : 'bg-white border-slate-100 text-slate-400 hover:border-slate-200'
                            }`}
                        >
                            <Car className={`w-6 h-6 ${vehicleType === 'CAR' ? 'text-emerald-600' : 'text-slate-300'}`} />
                            <span className="text-[10px] font-bold uppercase tracking-wider">Car</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setVehicleType('BIKE')}
                            className={`flex flex-col items-center gap-2 p-3 rounded-2xl border-2 transition-all ${
                                vehicleType === 'BIKE' 
                                ? 'bg-emerald-50 border-emerald-500 text-emerald-700 shadow-md shadow-emerald-500/10' 
                                : 'bg-white border-slate-100 text-slate-400 hover:border-slate-200'
                            }`}
                        >
                            <Bike className={`w-6 h-6 ${vehicleType === 'BIKE' ? 'text-emerald-600' : 'text-slate-300'}`} />
                            <span className="text-[10px] font-bold uppercase tracking-wider">Bike</span>
                        </button>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-sm font-bold text-slate-700 ml-1">Vehicle License Plate</label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                            {vehicleType === 'CAR' ? <Car className="w-5 h-5" /> : <Bike className="w-5 h-5" />}
                        </div>
                        <input type="text" value={vehicle} onChange={(e) => setVehicle(e.target.value.toUpperCase())} placeholder="e.g. MH12AB1234" className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all font-bold text-slate-800 uppercase" />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="col-span-2 space-y-2">
                            <label className="text-sm font-bold text-slate-700 ml-1 flex items-center justify-between">
                               <span>Parking Duration</span>
                               <span className="text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded text-xs">{duration} Hour(s)</span>
                            </label>
                            <div className="flex items-center gap-4 bg-slate-50 border border-slate-200 rounded-2xl p-2">
                                <button 
                                  type="button"
                                  onClick={() => setDuration(Math.max(1, duration - 1))}
                                  className="w-10 h-10 flex items-center justify-center bg-white border border-slate-200 rounded-xl text-slate-600 hover:text-emerald-600 hover:border-emerald-200 transition-all shadow-sm active:scale-90"
                                >
                                    -
                                </button>
                                <input 
                                    type="range" 
                                    min="1" 
                                    max="24" 
                                    value={duration} 
                                    onChange={(e) => setDuration(parseInt(e.target.value))}
                                    className="flex-1 h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                                />
                                <button 
                                  type="button"
                                  onClick={() => setDuration(Math.min(24, duration + 1))}
                                  className="w-10 h-10 flex items-center justify-center bg-white border border-slate-200 rounded-xl text-slate-600 hover:text-emerald-600 hover:border-emerald-200 transition-all shadow-sm active:scale-90"
                                >
                                    +
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Mock UPI Input */}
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

                  <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                    <div>
                      <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Total Payable</p>
                      <p className="text-2xl font-black text-slate-900">₹{totalCharge}</p>
                    </div>
                    <button type="submit" disabled={status === 'loading'} className="px-6 py-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold rounded-xl shadow-lg shadow-emerald-600/25 active:scale-95 disabled:opacity-70 flex items-center gap-2">
                      {status === 'loading' ? 'Processing...' : (
                        <>
                            <IndianRupee className="w-4 h-4" />
                            Pay ₹{advancePayment}
                        </>
                      )}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </motion.div>
        </div>
      </AnimatePresence>
    </>
  );
}
