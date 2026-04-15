'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { initiateBookingPayment, verifyBookingPayment } from '@/app/actions/booking-payment';
import { verifyPayment } from '@/app/actions/booking';
import { Smartphone, Calendar, Clock, Car, ChevronLeft, ShieldCheck, AlertCircle, CheckCircle, CreditCard } from 'lucide-react';
import Link from 'next/link';

export default function BookingPayPage() {
  const { bookingId } = useParams() as { bookingId: string };
  const router = useRouter();
  
  const [loading, setLoading] = useState(true);
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [booking, setBooking] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [upiId, setUpiId] = useState('');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    async function loadBooking() {
      setLoading(true);
      const res = await initiateBookingPayment(bookingId);
      if (res.success) {
        setBooking(res.data);
      } else {
        setError(res.error || 'Failed to load booking details');
      }
      setLoading(false);
    }
    loadBooking();
  }, [bookingId]);

  const handlePayment = async () => {
    if (!booking || !bookingId) return;
    
    if (!upiId.trim()) {
        setError('Please enter your UPI ID');
        return;
    }

    setPaymentLoading(true);
    setError(null);

    try {
        if (upiId === 'success@test') {
            const verifyResult = await verifyPayment(
                bookingId,
                'MOCK_PAYMENT_ID',
                'MOCK_ORDER_ID',
                'MOCK_SUCCESS_SIGNATURE'
            );

            if (verifyResult.success) {
                setSuccess(true);
                setTimeout(() => {
                    router.push('/customer/bookings');
                }, 3000);
            } else {
                throw new Error('Payment verification failed.');
            }
        } else {
            throw new Error('Payment failed. Use success@test for testing.');
        }
    } catch (err: any) {
        setError(err.message || 'An unexpected error occurred');
    } finally {
        setPaymentLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
            <div className="w-10 h-10 border-4 border-emerald-500/30 border-t-emerald-600 rounded-full animate-spin"></div>
            <p className="text-slate-500 font-bold animate-pulse">Initializing Checkout...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col py-12 px-4 relative overflow-hidden">
        {/* Decorative Background */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-100/30 rounded-full blur-3xl -z-10 -translate-y-1/2 translate-x-1/2" />
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-emerald-100/30 rounded-full blur-3xl -z-10 translate-y-1/2 -translate-x-1/2" />

        <div className="max-w-xl mx-auto w-full space-y-6 relative z-10">
            <Link 
                href="/customer/search" 
                className="inline-flex items-center gap-2 text-slate-500 hover:text-emerald-600 transition-colors font-bold text-sm mb-4"
            >
                <ChevronLeft size={16} />
                Cancel & Return
            </Link>

            <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white rounded-[2.5rem] shadow-2xl shadow-slate-200/60 overflow-hidden border border-white"
            >
                {/* Header Section */}
                <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-900 p-8 text-white relative">
                    <div className="absolute top-4 right-8 opacity-20">
                        <ShieldCheck size={80} />
                    </div>
                    <div className="relative z-10">
                        <span className="inline-block px-3 py-1 bg-emerald-500/20 backdrop-blur-md rounded-lg text-emerald-300 text-[10px] font-black uppercase tracking-widest mb-4 border border-emerald-500/30">
                            Secure Checkout • MOCK MODE
                        </span>
                        <h1 className="text-3xl font-black tracking-tight mb-2">Complete Reservation</h1>
                        <p className="text-slate-400 font-medium">Enter your UPI ID to confirm your parking spot.</p>
                    </div>
                </div>

                <div className="p-8 space-y-8">
                    {success ? (
                        <div className="text-center py-12">
                            <motion.div 
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                transition={{ type: 'spring', damping: 12 }}
                                className="w-24 h-24 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg shadow-emerald-600/10"
                            >
                                <CheckCircle size={48} />
                            </motion.div>
                            <h2 className="text-2xl font-black text-slate-900 mb-2">Payment Confirmed!</h2>
                            <p className="text-slate-500 font-medium max-w-xs mx-auto mb-8">
                                Your spot has been reserved. You are being redirected to your bookings history...
                            </p>
                            <Link 
                                href="/customer/bookings"
                                className="inline-block px-8 py-3 bg-slate-900 text-white font-bold rounded-2xl hover:bg-black transition-all active:scale-95"
                            >
                                View My Bookings
                            </Link>
                        </div>
                    ) : (
                        <>
                            {error && (
                                <motion.div 
                                    initial={{ opacity: 0, x: -20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    className="p-4 bg-rose-50 border border-rose-100 rounded-2xl flex gap-3 text-rose-600"
                                >
                                    <AlertCircle size={20} className="shrink-0" />
                                    <p className="text-sm font-bold">{error}</p>
                                </motion.div>
                            )}

                            <div className="space-y-6">
                                {/* Booking Summary */}
                                <div className="bg-slate-50 rounded-3xl p-6 border border-slate-100 space-y-6 relative overflow-hidden">
                                    <div className="flex justify-between items-start relative z-10">
                                        <div>
                                            <h3 className="font-black text-slate-900 text-lg uppercase tracking-tight line-clamp-1">{booking?.bookingDetails?.lotName}</h3>
                                            <p className="text-xs text-slate-500 font-bold flex items-center gap-1.5 mt-1">
                                                <Car size={14} className="text-emerald-600" />
                                                Vehicle: <span className="text-slate-900">{booking?.bookingDetails?.plate}</span>
                                            </p>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest mb-1 leading-none">Total Charge</p>
                                            <p className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-br from-slate-900 to-emerald-700">₹{booking?.bookingDetails?.totalCharge}</p>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-200/50">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-slate-400 border border-slate-100">
                                                <Calendar size={18} />
                                            </div>
                                            <div>
                                                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Date</p>
                                                <p className="text-sm font-black text-slate-800">{mounted ? new Date().toLocaleDateString() : '...'}</p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-slate-400 border border-slate-100">
                                                <Clock size={18} />
                                            </div>
                                            <div>
                                                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Duration</p>
                                                <p className="text-sm font-black text-slate-800">{booking?.bookingDetails?.duration} Hours</p>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* UPI Input */}
                                <div className="space-y-3 p-6 bg-emerald-50/50 border border-emerald-100 rounded-[2rem]">
                                    <label className="text-xs font-black text-emerald-800 uppercase tracking-widest flex items-center gap-2 mb-1">
                                        <Smartphone className="w-4 h-4" />
                                        Enter UPI ID (Test Mode)
                                    </label>
                                    <input 
                                        type="text" 
                                        value={upiId} 
                                        onChange={(e) => setUpiId(e.target.value)} 
                                        placeholder="e.g. success@test" 
                                        className="w-full px-5 py-4 bg-white border border-emerald-200 rounded-2xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all font-bold text-slate-800 text-lg" 
                                    />
                                    <p className="text-[10px] text-emerald-600 font-bold italic text-center">
                                        Use <span className="underline select-all cursor-pointer">success@test</span> for instant confirmation
                                    </p>
                                </div>

                                <button 
                                    onClick={handlePayment}
                                    disabled={paymentLoading || !booking}
                                    className="w-full h-16 bg-gradient-to-r from-emerald-600 via-emerald-700 to-slate-900 text-white font-black text-lg rounded-3xl shadow-2xl shadow-emerald-600/30 transition-all hover:shadow-emerald-600/40 active:scale-[0.98] disabled:opacity-70 disabled:active:scale-100 flex items-center justify-center gap-3 group"
                                >
                                    {paymentLoading ? (
                                        <div className="w-6 h-6 border-3 border-white/30 border-t-white rounded-full animate-spin" />
                                    ) : (
                                        <>
                                            <CreditCard size={24} className="group-hover:translate-x-[-2px] transition-transform" />
                                            Confirm Booking & Pay
                                        </>
                                    )}
                                </button>
                                
                                <p className="text-center text-[10px] text-slate-400 font-medium">
                                    Testing environment: No actual money will be charged. <br/>
                                    Mock processing powered by <span className="font-bold text-slate-700">ParkNet Internal System</span>
                                </p>
                            </div>
                        </>
                    )}
                </div>
            </motion.div>
        </div>
    </div>
  );
}
