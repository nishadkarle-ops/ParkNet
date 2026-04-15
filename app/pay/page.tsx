'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { getUnpaidSession, verifyPayment } from '@/app/actions/payment';
import Navbar from '@/components/Navbar';
import Script from 'next/script';
import { CreditCard, Search, Calendar, Clock, AlertCircle, CheckCircle } from 'lucide-react';
import { formatPlate, cleanPlate, isValidPlate } from '@/lib/plate-utils';

declare global {
    interface Window {
        Razorpay: any;
    }
}

export default function PayPage() {
  const [plateNumber, setPlateNumber] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [session, setSession] = useState<any>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!plateNumber) return;

    setLoading(true);
    setError(null);
    setSession(null);
    setSuccess(false);

    const result = await getUnpaidSession(cleanPlate(plateNumber));

    if (result.success) {
        setSession(result.data);
    } else {
        setError(result.error || 'No unpaid sessions found.');
    }
    setLoading(false);
  };

  const handlePayment = async () => {
    if (!session) return;
    setLoading(true);

    try {
        // We need to call a server action to get the order details
        // Since we can't import server actions directly into client components to pass to another function usually,
        // we'll use a fetch or another action. Let's use the action we defined earlier.
        // Wait, I can import initiatePayment from actions.
        
        const { initiatePayment } = await import('@/app/actions/payment');
        const orderResult = await initiatePayment(session.id);

        if (!orderResult.success || !orderResult.data) {
            throw new Error(orderResult.error || 'Failed to initiate payment');
        }

        const { orderId, amount, currency, keyId } = orderResult.data;

        const options = {
            key: keyId,
            amount: amount,
            currency: currency,
            name: "Smart Parking Finder",
            description: `Parking Fee: ${session.plateNumber}`,
            order_id: orderId,
            handler: async function (response: any) {
                try {
                    const verifyResult = await verifyPayment(
                        response.razorpay_payment_id,
                        response.razorpay_order_id,
                        response.razorpay_signature,
                        session.id
                    );

                    if (verifyResult.success) {
                        setSuccess(true);
                        setSession(null);
                    } else {
                        setError('Payment verification failed.');
                    }
                } catch (err) {
                    setError('Failed to verify payment.');
                }
            },
            theme: {
                color: "#2563EB"
            }
        };

        const rzp1 = new window.Razorpay(options);
        rzp1.on('payment.failed', function (response: any){
            setError(response.error.description || 'Payment failed');
        });
        rzp1.open();

    } catch (err) {
        setError((err as Error).message);
    } finally {
        setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-50">
        <Script
            id="razorpay-checkout-js"
            src="https://checkout.razorpay.com/v1/checkout.js"
        />
        <Navbar />
        
        <div className="max-w-md mx-auto px-4 py-12">
            <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white rounded-3xl shadow-xl overflow-hidden border border-slate-100"
            >
                {/* Header */}
                <div className="bg-slate-900 px-8 py-6 text-white text-center">
                    <h1 className="text-2xl font-black tracking-tight mb-2">Pay Parking Fee</h1>
                    <p className="text-slate-400 text-sm font-medium">Clear your dues securely online</p>
                </div>

                <div className="p-8">
                    {/* Success State */}
                    {success ? (
                        <div className="text-center py-8">
                            <motion.div 
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-6"
                            >
                                <CheckCircle size={40} />
                            </motion.div>
                            <h2 className="text-2xl font-bold text-slate-800 mb-2">Payment Successful!</h2>
                            <p className="text-slate-500 mb-8">Thank you for paying. You can now park again.</p>
                            <button 
                                onClick={() => { setSuccess(false); setPlateNumber(''); }}
                                className="w-full bg-slate-100 text-slate-700 font-bold py-3 rounded-xl hover:bg-slate-200 transition-colors"
                            >
                                Pay Another
                            </button>
                        </div>
                    ) : (
                        <>
                            {/* Search Form */}
                            <form onSubmit={handleSearch} className="mb-8">
                                <label className="block text-sm font-bold text-slate-700 mb-2">Vehicle License Plate</label>
                                <div className="flex gap-2">
                                    <input 
                                        type="text" 
                                        value={plateNumber}
                                        onChange={(e) => setPlateNumber(formatPlate(e.target.value))}
                                        placeholder="KA-01-AB-1234"
                                        maxLength={13}
                                        className={`flex-1 px-4 py-3 bg-slate-50 border rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-mono uppercase font-bold text-slate-900 transition-all ${
                                            plateNumber && !isValidPlate(plateNumber) ? 'border-rose-300 bg-rose-50/30' : 'border-slate-200'
                                        }`}
                                    />
                                    <button 
                                        type="submit"
                                        disabled={loading || !isValidPlate(plateNumber)}
                                        className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white p-3 rounded-xl transition-colors"
                                    >
                                        {loading ? <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Search size={24} />}
                                    </button>
                                </div>
                            </form>

                            {/* Error Message */}
                            {error && (
                                <motion.div 
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: 'auto' }}
                                    className="mb-6 bg-rose-50 border border-rose-100 p-4 rounded-xl flex gap-3 text-rose-600"
                                >
                                    <AlertCircle size={20} className="shrink-0" />
                                    <p className="text-sm font-bold">{error}</p>
                                </motion.div>
                            )}

                            {/* Session Details */}
                            {session && (
                                <motion.div 
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    className="space-y-6"
                                >
                                    <div className="bg-slate-50 rounded-2xl p-6 border border-slate-200 space-y-4">
                                        <div className="flex justify-between items-start">
                                            <div>
                                                <h3 className="font-bold text-slate-900">{session.parkingLotName}</h3>
                                                <p className="text-xs text-slate-500">{session.location}</p>
                                            </div>
                                            <div className="text-right">
                                                <p className="text-xs text-slate-400 font-bold uppercase mb-1">Total Due</p>
                                                <p className="text-2xl font-black text-slate-900">₹{session.totalCharge?.toFixed(2)}</p>
                                            </div>
                                        </div>

                                        <div className="w-full h-px bg-slate-200" />

                                        <div className="grid grid-cols-2 gap-4 text-sm">
                                            <div>
                                                <p className="text-slate-400 text-xs font-bold uppercase mb-1">Entry Time</p>
                                                <p className="font-medium text-slate-700">
                                                    {mounted ? new Date(session.entryTime).toLocaleString() : '...'}
                                                </p>
                                            </div>
                                            <div>
                                                <p className="text-slate-400 text-xs font-bold uppercase mb-1">Exit Time</p>
                                                <p className="font-medium text-slate-700">
                                                    {mounted ? new Date(session.exitTime).toLocaleString() : '...'}
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    
                                    <button 
                                        onClick={handlePayment}
                                        disabled={loading}
                                        className="w-full bg-slate-900 hover:bg-black text-white font-bold py-4 rounded-xl shadow-lg transition-all flex items-center justify-center gap-2"
                                    >
                                        <CreditCard size={20} />
                                        Pay & Clear Dues
                                    </button>
                                </motion.div>
                            )}
                        </>
                    )}
                </div>
            </motion.div>
        </div>
    </main>
  );
}
