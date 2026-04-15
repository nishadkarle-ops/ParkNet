'use client';

import React from 'react';
import { History, Car, Bike, Mail, Phone, MapPin } from 'lucide-react';
import { ParkingSession } from '@/lib/types';

interface HistoryTableProps {
  sessions: ParkingSession[];
  title?: string;
  showLocation?: boolean;
}

export default function HistoryTable({ sessions, title = "Parking History", showLocation = false }: HistoryTableProps) {
  if (!sessions || sessions.length === 0) {
    return (
      <div className="bg-slate-50/50 backdrop-blur-sm border border-slate-200/50 p-12 rounded-2xl text-center shadow-inner">
        <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-slate-100 flex items-center justify-center">
            <History size={32} className="text-slate-300" />
        </div>
        <h3 className="text-lg font-bold text-slate-600 mb-2">No History Yet</h3>
        <p className="text-sm text-slate-500 font-medium">Completed parking sessions will appear here.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600">
            <History size={18} />
          </div>
          {title} ({sessions.length} sessions)
        </h3>
      </div>

      <div className="relative overflow-hidden rounded-2xl bg-white/40 backdrop-blur-xl border border-white/20 shadow-lg shadow-slate-900/5">
        <div className="absolute inset-0 bg-gradient-to-br from-slate-50/50 to-transparent pointer-events-none" />
        
        <div className="relative overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-200/50">
                <th className="px-6 py-4 text-left font-bold text-xs text-slate-500 uppercase tracking-wider">Vehicle</th>
                <th className="px-6 py-4 text-left font-bold text-xs text-slate-500 uppercase tracking-wider">Contact</th>
                <th className="px-6 py-4 text-left font-bold text-xs text-slate-500 uppercase tracking-wider">Address</th>
                {showLocation && (
                  <th className="px-6 py-4 text-left font-bold text-xs text-slate-500 uppercase tracking-wider">Location</th>
                )}
                <th className="px-6 py-4 text-left font-bold text-xs text-slate-500 uppercase tracking-wider">Entry Time</th>
                <th className="px-6 py-4 text-left font-bold text-xs text-slate-500 uppercase tracking-wider">Exit Time</th>
                <th className="px-6 py-4 text-left font-bold text-xs text-slate-500 uppercase tracking-wider">Duration</th>
                <th className="px-6 py-4 text-right font-bold text-xs text-slate-500 uppercase tracking-wider">Charge</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sessions.map((session) => {
                const entryDate = new Date(session.entryTime);
                const exitDate = session.exitTime ? new Date(session.exitTime) : null;
                const duration = exitDate 
                  ? Math.round((exitDate.getTime() - entryDate.getTime()) / 60000) 
                  : 0;
                
                return (
                  <tr key={session.id} className="group hover:bg-white/60 transition-all duration-200">
                    <td className="px-6 py-5">
                      <div className="relative w-max">
                        <div className="h-8 w-20 bg-slate-100 border border-slate-200 rounded flex items-center justify-center">
                          <span className="text-[10px] font-black text-slate-900 font-mono tracking-widest">
                            {session.plateNumber}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex flex-col gap-1">
                        {session.customerName ? (
                            <span className="text-sm font-bold text-slate-900">{session.customerName}</span>
                        ) : (
                            <span className="text-xs font-bold text-slate-600">Walk-in Guest</span>
                        )}
                        <div className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[10px] font-bold self-start ${
                          session.vehicleType === 'BIKE' 
                          ? 'bg-purple-50 border-purple-100 text-purple-600' 
                          : 'bg-indigo-50 border-indigo-100 text-indigo-600'
                        }`}>
                          {session.vehicleType === 'BIKE' ? <Bike size={10} /> : <Car size={10} />}
                          {session.vehicleType || 'CAR'}
                        </div>
                      </div>
                    </td>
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
                          {session.customerPhone || '—'}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-2 text-slate-400 text-[10px] font-bold max-w-[150px] truncate">
                        <MapPin size={12} className="text-slate-500 shrink-0" />
                        {session.customerAddress || 'Local Registry'}
                      </div>
                    </td>
                    {showLocation && (
                      <td className="px-6 py-5">
                        <div className="text-sm font-bold text-slate-900">{session.parkingLotName || 'Universal Park'}</div>
                        <div className="text-[10px] text-slate-400 font-bold uppercase">Location</div>
                      </td>
                    )}
                    <td className="px-6 py-5">
                      <div className="text-sm font-semibold text-slate-900">
                        {entryDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                      <div className="text-[10px] text-slate-400 font-bold uppercase mt-0.5">
                        {entryDate.toLocaleDateString()}
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <div className="text-sm font-semibold text-slate-900">
                        {exitDate?.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                      <div className="text-[10px] text-slate-400 font-bold uppercase mt-0.5">
                        {exitDate?.toLocaleDateString()}
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-slate-100 text-slate-700">
                        <span className="text-xs font-bold tabular-nums">
                          {Math.floor(duration / 60)}h {duration % 60}m
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-5 text-right">
                      <span className="text-sm font-black text-slate-900">
                        ₹{session.totalCharge?.toFixed(2) || '0.00'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
