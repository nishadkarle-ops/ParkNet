'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { initiateReservation, completeReservation } from '@/app/actions/reservation';
import { ParkingData } from '@/services/parkingApi';
import { X, Calendar, Clock, Car, CreditCard, CheckCircle, AlertCircle } from 'lucide-react';
import { formatPlate, isValidPlate, cleanPlate } from '@/lib/plate-utils';
import Script from 'next/script';

declare global {
    interface Window {
        Razorpay: any;
    }
}

interface ReservationModalProps {
  isOpen: boolean;
  onClose: () => void;
  parking: ParkingData | null;
}

export default function ReservationModal({ isOpen, onClose, parking }: ReservationModalProps) {
  const [step, setStep] = useState<'DETAILS' | 'SUCCESS'>('DETAILS');
  const [plateNumber, setPlateNumber] = useState('');
  const [startTime, setStartTime] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reservationResult, setReservationResult] = useState<any>(null);

  // Default start time to next 15 min slot
  React.useEffect(() => {
    if (isOpen) {
        const now = new Date();
        now.setMinutes(now.getMinutes() + 15);
        now.setSeconds(0);
        now.setMilliseconds(0);
        // Format for datetime-local input (YYYY-MM-DDTHH:mm)
        const offset = now.getTimezoneOffset() * 60000;
        const localISOTime = (new Date(now.getTime() - offset)).toISOString().slice(0, 16);
        setStartTime(localISOTime);
        setStep('DETAILS');
        setError(null);
        setPlateNumber('');
    }
  }, [isOpen]);

  if (!isOpen || !parking) return null;

  const handleReserve = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
        // Validate time
        const selectedTime = new Date(startTime);
        const now = new Date();
        const diff = (selectedTime.getTime() - now.getTime()) / 60000;
        
        if (diff < -5) {
            throw new Error("Start time cannot be in the past.");
        }
        if (diff > 60) {
            throw new Error("You can only reserve up to 60 minutes in advance.");
        }

        if (!isValidPlate(plateNumber)) {
            throw new Error("Please enter a valid license plate number (e.g., KA-01-AB-1234)");
        }

        // 1. Initiate Reservation
        const initResult = await initiateReservation(parking.id.toString(), cleanPlate(plateNumber), selectedTime.toISOString());

        if (!initResult.success || !initResult.data) {
            throw new Error(initResult.error || 'Failed to initiate reservation');
        }

        const { orderId, amount, currency, keyId, reservationId, prefill } = initResult.data;

        // 2. Open Razorpay
        const options = {
            key: keyId,
            amount: amount,
            currency: currency,
            name: "Smart Parking Finder",
            description: `Reservation for ${parking.name}`,
            order_id: orderId,
            prefill: prefill,
            handler: async function (response: any) {
                try {
                    // 3. Complete Reservation
                    const completeResult = await completeReservation(
                        response.razorpay_payment_id,
                        response.razorpay_order_id,
                        response.razorpay_signature,
                        reservationId
                    );

                    if (completeResult.success) {
                        setReservationResult(completeResult.data);
                        setStep('SUCCESS');
                    } else {
                        setError(completeResult.error || 'Payment verification failed');
                    }
                } catch (err) {
                    setError('Failed to complete reservation after payment.');
                }
            },
            theme: {
                color: "#0F172A"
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
        setIsSubmitting(false);
    }
  };

  const price = parking.reservationPrice || parking.pricePerHour;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
        <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
        />
        
        <motion.div 
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="relative bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden"
        >
            {/* Header */}
            <div className="bg-slate-50 px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                <div>
                    <h3 className="text-lg font-black text-slate-800">Reserve Spot</h3>
                    <p className="text-xs text-slate-500 font-medium">{parking.name}</p>
                </div>
                <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full transition-colors text-slate-400 hover:text-slate-600">
                    <X size={20} />
                </button>
            </div>

            {step === 'DETAILS' ? (
                <form onSubmit={handleReserve} className="p-6 space-y-6">
                    {/* Price Info */}
                    <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4 flex items-center gap-4">
                        <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center text-blue-600">
                            <CreditCard size={20} />
                        </div>
                        <div>
                            <p className="text-xs font-bold text-blue-600 uppercase tracking-wider">Reservation Fee</p>
                            <p className="text-xl font-black text-slate-900">₹{price}<span className="text-sm font-medium text-slate-400">/hr</span></p>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <div>
                            <label className="block text-sm font-bold text-slate-700 mb-1">Vehicle Plate Number</label>
                            <div className="relative">
                                <Car className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                                <input 
                                    type="text" 
                                    required
                                    value={plateNumber}
                                    onChange={e => setPlateNumber(formatPlate(e.target.value))}
                                    placeholder="KA-01-AB-1234"
                                    maxLength={13}
                                    className={`w-full pl-10 pr-4 py-3 bg-slate-50 border rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-mono uppercase font-bold text-slate-800 placeholder:normal-case placeholder:font-normal transition-all ${
                                        plateNumber && !isValidPlate(plateNumber) ? 'border-rose-300 bg-rose-50/30' : 'border-slate-200'
                                    }`}
                                />
                            </div>
                            {plateNumber && !isValidPlate(plateNumber) && (
                                <p className="text-[10px] text-rose-500 font-bold mt-1.5 flex items-center gap-1.5">
                                    <AlertCircle size={10} />
                                    Invalid format. Expected: AA-00-AA-0000
                                </p>
                            )}
                        </div>

                        <div>
                            <label className="block text-sm font-bold text-slate-700 mb-1">Start Time (Max 1hr ahead)</label>
                            <div className="relative">
                                <Clock className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                                <input 
                                    type="datetime-local" 
                                    required
                                    value={startTime}
                                    onChange={e => setStartTime(e.target.value)}
                                    className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-medium text-slate-800"
                                />
                            </div>
                            <p className="text-[10px] text-slate-400 mt-1 pl-1">Reservation is valid for 1 hour from start time.</p>
                        </div>
                    </div>

                    {error && (
                        <div className="text-xs font-bold text-rose-500 bg-rose-50 p-3 rounded-xl border border-rose-100">
                            {error}
                        </div>
                    )}

                    <div className="pt-2">
                        <Script
                            id="razorpay-checkout-js"
                            src="https://checkout.razorpay.com/v1/checkout.js"
                        />
                        <button 
                            type="submit" 
                            disabled={isSubmitting || !isValidPlate(plateNumber)}
                            className="w-full bg-slate-900 hover:bg-black text-white font-bold py-4 rounded-xl shadow-xl shadow-slate-200 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                        >
                            {isSubmitting ? (
                                <>Processing...</> 
                            ) : (
                                <>Pay & Reserve Spot</>
                            )}
                        </button>
                    </div>
                </form>
            ) : (
                <div className="p-8 flex flex-col items-center text-center">
                    <motion.div 
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        className="w-20 h-20 bg-emerald-100 text-emerald-500 rounded-full flex items-center justify-center mb-6"
                    >
                        <CheckCircle size={40} />
                    </motion.div>
                    <h3 className="text-2xl font-black text-slate-800 mb-2">Spot Reserved!</h3>
                    <p className="text-slate-500 mb-8 max-w-xs">
                        Your spot at <strong>{parking.name}</strong> is confirmed. Please arrive by {new Date(reservationResult.startTime).toLocaleTimeString()}.
                    </p>

                    <div className="bg-slate-50 rounded-2xl p-4 w-full mb-8 border border-slate-100">
                        <div className="flex justify-between mb-2">
                            <span className="text-xs text-slate-400 font-bold uppercase">Plate</span>
                            <span className="text-sm font-mono font-bold text-slate-900">{reservationResult.plateNumber}</span>
                        </div>
                        <div className="flex justify-between mb-2">
                             <span className="text-xs text-slate-400 font-bold uppercase">Valid Until</span>
                             <span className="text-sm font-bold text-slate-900">{new Date(reservationResult.endTime).toLocaleTimeString()}</span>
                        </div>
                         <div className="flex justify-between">
                             <span className="text-xs text-slate-400 font-bold uppercase">Amount Paid</span>
                             <span className="text-sm font-bold text-emerald-600">₹{reservationResult.price}</span>
                        </div>
                    </div>

                    <button 
                        onClick={onClose}
                        className="w-full bg-white border-2 border-slate-100 hover:border-slate-200 text-slate-700 font-bold py-3 rounded-xl transition-colors"
                    >
                        Close Ticket
                    </button>
                </div>
            )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
