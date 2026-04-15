'use client';

import React, { useState, useEffect } from 'react';
import { processManualExit } from '@/app/actions/parking';
import { LogOut, Clock, AlertCircle, Car, Bike, Mail, Phone, MapPin } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { ParkingSession } from '@/lib/types';

interface LiveSessionTableProps {
  sessions: ParkingSession[];
  showLocation?: boolean;
}

export default function LiveSessionTable({ sessions, showLocation = false }: LiveSessionTableProps) {
  const [activeSessions, setActiveSessions] = useState(sessions);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const router = useRouter();

  useEffect(() => {
    setMounted(true);
    const interval = setInterval(() => {
        router.refresh();
    }, 10000); // Poll every 10 seconds
    
    return () => clearInterval(interval);
  }, [router]);

  useEffect(() => {
      setActiveSessions(sessions);
  }, [sessions]);

  const handleManualExit = async (sessionId: string) => {
      if (!confirm("Are you sure you want to force exit this session? This action cannot be undone.")) return;
      
      const reason = prompt("Please enter a reason for manual exit (e.g. 'Camera missed exit', 'Cash payment'):");
      if (!reason) return;

      setProcessingId(sessionId);
      const result = await processManualExit(sessionId, reason);
      
      if (result.success) {
          setActiveSessions(prev => prev.filter(s => s.id !== sessionId));
      } else {
          alert('Failed to exit session: ' + result.error);
      }
      setProcessingId(null);
  };

  if (!activeSessions || activeSessions.length === 0) {
      return (
          <div className="relative overflow-hidden rounded-2xl bg-white/40 backdrop-blur-xl border border-white/20 shadow-lg shadow-slate-900/5">
            <div className="absolute inset-0 bg-gradient-to-br from-slate-50/50 to-transparent" />
            <div className="relative text-center py-16 px-6">
              <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-slate-100 flex items-center justify-center">
                <AlertCircle className="text-slate-400" size={32} />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-1">No Active Sessions</h3>
              <p className="text-sm text-slate-500 font-medium">All parking slots are currently available</p>
            </div>
          </div>
      );
  }

  return (
    <div className="relative overflow-hidden rounded-2xl bg-white/40 backdrop-blur-xl border border-white/20 shadow-lg shadow-slate-900/5">
      {/* Gradient Overlay */}
      <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 via-transparent to-purple-500/5 pointer-events-none" />
      
      <div className="relative overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-slate-200/50">
              <th className="px-6 py-4 text-left">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Vehicle</span>
              </th>
              <th className="px-6 py-4 text-left">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Customer</span>
              </th>
              <th className="px-6 py-4 text-left">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Vehicle Type</span>
              </th>
              <th className="px-6 py-4 text-left">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Contact</span>
              </th>
              <th className="px-6 py-4 text-left">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Address</span>
              </th>
              {showLocation && (
                <th className="px-6 py-4 text-left">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Location</span>
                </th>
              )}
              <th className="px-6 py-4 text-left">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Entry Time</span>
              </th>
              <th className="px-6 py-4 text-left">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Duration</span>
              </th>
              <th className="px-6 py-4 text-left">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Rate</span>
              </th>
              <th className="px-6 py-4 text-right">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {activeSessions.map((session, index) => (
              <tr 
                key={session.id}
                className="group border-b border-slate-200/30 last:border-0 hover:bg-white/60 transition-all duration-200"
              >
                {/* License Plate */}
                <td className="px-6 py-5">
                  <div className="flex flex-col gap-1">
                    <div className="relative w-max">
                      <div className="h-10 w-24 bg-gradient-to-br from-yellow-100 to-yellow-50 border-2 border-yellow-400 rounded-lg flex items-center justify-center shadow-sm">
                        <span className="text-xs font-black text-slate-900 font-mono tracking-widest">
                          {session.plateNumber}
                        </span>
                      </div>
                      <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/40 to-transparent rounded-lg pointer-events-none" />
                    </div>
                    {session.note?.includes('Portal') && (
                      <span className="text-[10px] font-black text-cyan-600 uppercase tracking-tighter bg-cyan-50 px-1.5 py-0.5 rounded border border-cyan-100 self-start">
                        Portal Booking
                      </span>
                    )}
                  </div>
                </td>

                {/* Customer */}
                <td className="px-6 py-5">
                   {session.customerName ? (
                      <span className="text-sm font-bold text-slate-900">{session.customerName}</span>
                   ) : (
                     <span className="text-xs font-bold text-slate-600">Walk-in Guest</span>
                   )}
                </td>

                {/* Vehicle Type */}
                <td className="px-6 py-5">
                   <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border ${
                     session.vehicleType === 'BIKE' 
                     ? 'bg-purple-50 border-purple-200 text-purple-700' 
                     : 'bg-indigo-50 border-indigo-200 text-indigo-700'
                   }`}>
                     {session.vehicleType === 'BIKE' ? <Bike size={14} /> : <Car size={14} />}
                     <span className="text-[10px] font-bold uppercase tracking-wider">
                       {session.vehicleType || 'CAR'}
                     </span>
                   </div>
                </td>

                {/* Contact */}
                <td className="px-6 py-5">
                   <div className="space-y-1">
                      {session.customerEmail && (
                        <div className="flex items-center gap-2 text-slate-400 text-[10px] font-bold">
                          <Mail size={12} className="text-slate-500" />
                          {session.customerEmail}
                        </div>
                      )}
                      <div className="flex items-center gap-2 text-slate-400 text-[10px] font-bold tabular-nums">
                        <Phone size={12} className="text-slate-500" />
                        {session.customerPhone || 'Walk-in'}
                      </div>
                   </div>
                </td>

                {/* Address */}
                <td className="px-6 py-5">
                   <div className="flex items-center gap-2 text-slate-400 text-[10px] font-bold max-w-[150px] truncate">
                      <MapPin size={12} className="text-slate-500 truncate shrink-0" />
                      {session.customerAddress || 'Local Registry'}
                   </div>
                </td>

                {showLocation && (
                  <td className="px-6 py-5">
                    <div className="text-sm font-bold text-slate-900">
                      {session.parkingLotName || 'Universal Park'}
                    </div>
                    <div className="text-[10px] text-slate-400 font-bold uppercase tracking-tight">Parking Area</div>
                  </td>
                )}

                {/* Entry Time */}
                <td className="px-6 py-5">
                  <div className="text-sm font-semibold text-slate-900">
                    {mounted ? new Date(session.entryTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '...'}
                  </div>
                  <div className="text-xs text-slate-500 font-medium mt-0.5">
                    {mounted ? new Date(session.entryTime).toLocaleDateString() : '...'}
                  </div>
                </td>

                {/* Duration */}
                <td className="px-6 py-5">
                  <LiveTimer startTime={session.entryTime} />
                </td>

                {/* Rate */}
                <td className="px-6 py-5">
                  <div className="inline-flex items-baseline gap-1 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200/50">
                    <span className="text-sm font-black text-emerald-700">₹{session.rateAtEntry}</span>
                    <span className="text-xs font-medium text-emerald-600">/hr</span>
                  </div>
                </td>

                {/* Actions */}
                <td className="px-6 py-5 text-right">
                  <button 
                    onClick={() => handleManualExit(session.id)}
                    disabled={processingId === session.id}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-rose-500 to-rose-600 hover:from-rose-600 hover:to-rose-700 text-white font-bold text-xs uppercase tracking-wider shadow-lg shadow-rose-500/30 hover:shadow-xl hover:shadow-rose-500/40 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 hover:-translate-y-0.5"
                  >
                    {processingId === session.id ? (
                      <>
                        <div className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        <span>Processing...</span>
                      </>
                    ) : (
                      <>
                        <LogOut size={14} />
                        <span>Manual Exit</span>
                      </>
                    )}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

interface LiveTimerProps {
  startTime: string;
}

function LiveTimer({ startTime }: LiveTimerProps) {
    const [elapsed, setElapsed] = useState('');

    useEffect(() => {
        const updateTimer = () => {
            const start = new Date(startTime);
            const now = new Date();
            const diffMs = now.getTime() - start.getTime();
            
            const hours = Math.floor(diffMs / 3600000);
            const minutes = Math.floor((diffMs % 3600000) / 60000);
            
            setElapsed(`${hours}h ${minutes}m`);
        };

        updateTimer();
        const interval = setInterval(updateTimer, 60000); // Update every minute

        return () => clearInterval(interval);
    }, [startTime]);

    return (
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-indigo-50 border border-indigo-200/50">
            <div className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-500"></span>
            </div>
            <span className="text-sm font-black text-indigo-700 tabular-nums">{elapsed}</span>
        </div>
    );
}

