'use client';

import React, { useState, useEffect } from 'react';
import { getAdvancedAnalytics } from '@/app/actions/analytics';
import { 
  Activity, ArrowLeft, Calendar, TrendingUp, Users, Shield, BookOpen, AlertOctagon, Car, Wallet, ArrowUpRight, ArrowDownRight, RefreshCw
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';

export default function AdvancedAnalyticsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<'realtime' | 'booking' | 'revenue' | 'usage' | 'users' | 'owners' | 'complaints'>('realtime');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    setError('');
    const res = await getAdvancedAnalytics();
    if (res.success) {
      setData(res.data);
    } else {
      setError(res.error || 'Failed to load analytics');
    }
    setLoading(false);
  };

  const tabs = [
    { id: 'realtime', label: 'Real-Time Analytics', icon: <Activity size={18} /> },
    { id: 'booking', label: 'Booking Analytics', icon: <BookOpen size={18} /> },
    { id: 'revenue', label: 'Revenue Analytics', icon: <Wallet size={18} /> },
    { id: 'usage', label: 'Parking Usage Analytics', icon: <Car size={18} /> },
    { id: 'users', label: 'User Analytics', icon: <Users size={18} /> },
    { id: 'owners', label: 'Owner Analytics', icon: <Shield size={18} /> },
    { id: 'complaints', label: 'Complaint Analytics', icon: <AlertOctagon size={18} /> }
  ] as const;

  if (loading && !data) {
    return (
      <div className="min-h-screen bg-[#0f172a] text-slate-200 p-6 flex flex-col items-center justify-center">
        <div className="w-16 h-16 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mb-4" />
        <h2 className="text-xl font-bold text-white">Aggregating Platform Data...</h2>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0f172a] text-slate-200 p-6 lg:p-10">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <Link href="/admin" className="inline-flex items-center text-emerald-400 hover:text-emerald-300 text-sm font-bold mb-4 transition-colors">
              <ArrowLeft size={16} className="mr-2" />
              Back to Nexus
            </Link>
            <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
              <Activity className="text-emerald-500" size={32} />
              Advanced Analytics Suite
            </h1>
            <p className="text-slate-400 font-medium mt-1">Deep-dive metrics across 7 critical platform pillars</p>
          </div>
          <button onClick={loadData} className="px-6 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-black text-sm flex items-center gap-2 transition-colors">
             <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
             Sync Data
          </button>
        </div>

        {error && (
            <div className="p-4 bg-rose-500/10 border border-rose-500/20 text-rose-500 font-bold rounded-2xl mb-8 flex items-center gap-3">
                <AlertOctagon size={20} />
                {error}
            </div>
        )}

        <div className="flex flex-nowrap overflow-x-auto gap-2 pb-4 mb-8 custom-scrollbar">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-5 py-3 rounded-2xl whitespace-nowrap font-bold text-sm transition-all border ${
                  activeTab === tab.id 
                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/50 shadow-lg shadow-emerald-500/10' 
                    : 'bg-slate-900 border-slate-800 text-slate-500 hover:bg-slate-800 hover:text-slate-300'
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait">
           <motion.div
             key={activeTab}
             initial={{ opacity: 0, y: 10 }}
             animate={{ opacity: 1, y: 0 }}
             exit={{ opacity: 0, y: -10 }}
             transition={{ duration: 0.2 }}
           >
             {data && <TabContent tab={activeTab} data={data} />}
           </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

function TabContent({ tab, data }: { tab: string, data: any }) {
    switch (tab) {
        case 'realtime':
            return (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <MetricCard title="Live Core Sessions" value={data.realtime.liveBookings} subtitle="Active vehicles in system" icon={<Activity size={24} />} color="emerald" primary />
                    <MetricCard title="Current Global Slots" value={data.realtime.availableSlots} subtitle={`Out of ${data.usage.totalSpaces} total platform capacity`} icon={<Car size={24} />} color="indigo" />
                </div>
            );
        case 'booking':
            return (
                <div className="space-y-6">
                   <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <MetricCard title="Daily Growth" value={data.booking.metrics.daily} subtitle="Today's Bookings" color="emerald" />
                      <MetricCard title="Weekly Volume" value={data.booking.metrics.weekly} subtitle="Past 7 days" color="indigo" />
                      <MetricCard title="Monthly Scale" value={data.booking.metrics.monthly} subtitle="Past 30 days" color="violet" />
                      <MetricCard title="All Time" value={data.booking.metrics.total} subtitle="Platform total" color="slate" />
                   </div>
                   
                   <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <div className="bg-[#1e293b]/50 border border-slate-800 p-6 rounded-3xl">
                          <h3 className="text-sm font-black text-slate-400 uppercase tracking-widest mb-6">Booking Outcomes</h3>
                          <div className="space-y-4">
                              {data.booking.status.map((st: any, i: number) => (
                                  <div key={i} className="flex items-center justify-between p-4 bg-slate-900 rounded-2xl">
                                      <span className="font-bold text-white tracking-widest uppercase">{st.status}</span>
                                      <span className="font-black text-xl text-indigo-400">{st.count}</span>
                                  </div>
                              ))}
                          </div>
                      </div>
                      
                      <div className="bg-[#1e293b]/50 border border-slate-800 p-6 rounded-3xl">
                          <h3 className="text-sm font-black text-slate-400 uppercase tracking-widest mb-6">Peak Hour Heatmap</h3>
                          <div className="flex items-end h-40 gap-2 mt-auto">
                              {data.booking.peakHours.map((ph: any, i: number) => (
                                  <div key={i} className="flex-1 flex flex-col items-center justify-end gap-2 group">
                                     <div className="w-full bg-indigo-500 rounded-t-lg transition-all group-hover:bg-indigo-400" style={{ height: `${(ph.count / data.booking.peakHours[0].count) * 100}%`, minHeight: '10%' }} />
                                     <span className="text-[10px] text-slate-500 font-bold">{ph.hour}:00</span>
                                  </div>
                              ))}
                          </div>
                      </div>
                   </div>
                </div>
            );
        case 'revenue':
            return (
                <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <MetricCard title="Today's Earnings" value={`₹${data.revenue.metrics.daily.toLocaleString()}`} subtitle="Past 24 hours" icon={<Wallet size={24} />} color="emerald" primary />
                        <MetricCard title="Monthly Earnings" value={`₹${data.revenue.metrics.monthly.toLocaleString()}`} subtitle="Past 30 days" icon={<TrendingUp size={24} />} color="indigo" />
                        <MetricCard title="Total Vault" value={`₹${data.revenue.metrics.total.toLocaleString()}`} subtitle="Platform lifetime" color="slate" />
                    </div>
                    <div className="bg-rose-500/5 border border-rose-500/20 p-6 rounded-3xl flex items-center justify-between">
                        <div>
                            <h3 className="text-rose-500 font-bold mb-1">Failed Transactions</h3>
                            <p className="text-sm text-rose-400/70">Total dropped payments across customer portals</p>
                        </div>
                        <span className="text-3xl font-black text-rose-500">{data.revenue.metrics.failedTransactions}</span>
                    </div>
                </div>
            );
        case 'usage':
             return (
                 <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                     <div className="bg-[#1e293b]/50 border border-slate-800 p-6 rounded-3xl">
                          <h3 className="text-sm font-black text-slate-400 uppercase tracking-widest mb-6 text-emerald-400">🔥 High Demand Lots</h3>
                          <div className="space-y-3">
                              {data.usage.mostUsedLots.map((lot: any, i: number) => (
                                  <div key={i} className="flex items-center justify-between p-4 bg-slate-900 rounded-2xl">
                                      <span className="font-bold text-white">{lot.lotName || 'Unknown Lot'}</span>
                                      <span className="font-black text-emerald-400">{lot.usageCount} visits</span>
                                  </div>
                              ))}
                          </div>
                      </div>
                      <div className="bg-[#1e293b]/50 border border-slate-800 p-6 rounded-3xl">
                          <h3 className="text-sm font-black text-slate-400 uppercase tracking-widest mb-6 text-rose-400">❄️ Underutilized Lots</h3>
                          <div className="space-y-3">
                              {data.usage.leastUsedLots.map((lot: any, i: number) => (
                                  <div key={i} className="flex items-center justify-between p-4 bg-slate-900 rounded-2xl opacity-70">
                                      <span className="font-bold text-white">{lot.lotName || 'Unknown Lot'}</span>
                                      <span className="font-black text-rose-400">{lot.usageCount} visits</span>
                                  </div>
                              ))}
                          </div>
                      </div>
                 </div>
             )
        case 'users':
             return (
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <MetricCard title="Registered Users" value={data.users.totalRegistered} subtitle="Total platform customers" icon={<Users size={24} />} color="indigo" primary />
                    <MetricCard title="Active 30 Days" value={data.users.active30Days} subtitle="Unique returning patrons" icon={<Activity size={24} />} color="emerald" primary />
                 </div>
             )
        case 'owners':
             const topOwners = data.owners.performance.slice(0, 3);
             const lowOwners = [...data.owners.performance].reverse().slice(0, 3);
             return (
                 <div className="space-y-6">
                     <MetricCard title="Total Parking Owners" value={data.owners.totalOwners} subtitle="Platform registered owners" icon={<Shield size={24} />} color="indigo" primary />
                     
                     <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <div className="bg-[#1e293b]/50 border border-slate-800 p-6 rounded-3xl">
                            <h3 className="text-sm font-black text-slate-400 uppercase tracking-widest mb-6 text-emerald-400">🏆 Top-Performing Owners</h3>
                            <div className="space-y-3">
                                {topOwners.map((owner: any, i: number) => (
                                    <div key={i} className="flex items-center justify-between p-4 bg-slate-900 rounded-2xl">
                                        <span className="font-bold text-white">{owner.ownerName}</span>
                                        <span className="font-black text-emerald-400">₹{owner.totalRevenue.toLocaleString()}</span>
                                    </div>
                                ))}
                                {topOwners.length === 0 && <span className="text-slate-500 font-bold text-sm">No data available</span>}
                            </div>
                        </div>

                        <div className="bg-[#1e293b]/50 border border-slate-800 p-6 rounded-3xl">
                            <h3 className="text-sm font-black text-slate-400 uppercase tracking-widest mb-6 text-rose-400">📉 Low-Performing Owners</h3>
                            <div className="space-y-3">
                                {lowOwners.map((owner: any, i: number) => (
                                    <div key={i} className="flex items-center justify-between p-4 bg-slate-900 rounded-2xl opacity-75 border border-rose-500/10">
                                        <span className="font-bold text-white">{owner.ownerName}</span>
                                        <span className="font-black text-rose-400">₹{owner.totalRevenue.toLocaleString()}</span>
                                    </div>
                                ))}
                                {lowOwners.length === 0 && <span className="text-slate-500 font-bold text-sm">No data available</span>}
                            </div>
                        </div>
                     </div>

                     <div className="bg-[#1e293b]/50 border border-slate-800 p-6 rounded-3xl overflow-x-auto">
                        <h3 className="text-sm font-black text-slate-400 uppercase tracking-widest mb-6">Owner Earnings Comparison</h3>
                        <table className="w-full text-left">
                            <thead className="border-b border-slate-800 text-[10px] font-black text-slate-500 uppercase tracking-widest">
                                <tr>
                                    <th className="pb-4">Owner Name</th>
                                    <th className="pb-4">Platform Bookings</th>
                                    <th className="pb-4 text-right">Owner Revenue</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800/50">
                                {data.owners.performance.map((owner: any, i: number) => (
                                    <tr key={i}>
                                        <td className="py-4 font-bold text-white">{owner.ownerName}</td>
                                        <td className="py-4 font-bold text-slate-400">{owner.totalBookings}</td>
                                        <td className="py-4 font-black text-emerald-400 text-right">₹{owner.totalRevenue.toLocaleString()}</td>
                                    </tr>
                                ))}
                                {data.owners.performance.length === 0 && (
                                    <tr>
                                        <td colSpan={3} className="py-8 text-center text-slate-500 font-bold">No owner data to compare yet</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                     </div>
                 </div>
             );
        case 'complaints':
            return (
                <div className="space-y-6">
                   <div className="grid grid-cols-3 gap-4">
                      <MetricCard title="Total Claims" value={data.complaints.metrics.total} subtitle="Lifetime issues" color="slate" />
                      <MetricCard title="Pending Review" value={data.complaints.metrics.pending} subtitle="Requires action" color="rose" />
                      <MetricCard title="Resolved" value={data.complaints.metrics.resolved} subtitle="Fixed issues" color="emerald" />
                   </div>
                   
                   <div className="bg-[#1e293b]/50 border border-slate-800 p-6 rounded-3xl">
                      <h3 className="text-sm font-black text-slate-400 uppercase tracking-widest mb-6">Prevalent Issues</h3>
                      <div className="space-y-3">
                          {data.complaints.types.map((type: any, i: number) => (
                              <div key={i} className="flex items-center justify-between p-4 bg-slate-900/50 rounded-xl border border-slate-800">
                                  <span className="font-bold text-slate-300">{type.subject}</span>
                                  <span className="font-black text-rose-400 bg-rose-500/10 px-3 py-1 rounded-lg">{type.count} claims</span>
                              </div>
                          ))}
                      </div>
                   </div>
                </div>
            );
        default: return null;
    }
}

function MetricCard({ title, value, subtitle, icon, color, primary = false }: any) {
    const colorMap: Record<string, string> = {
        emerald: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500',
        indigo: 'bg-indigo-500/10 border-indigo-500/20 text-indigo-500',
        rose: 'bg-rose-500/10 border-rose-500/20 text-rose-500',
        violet: 'bg-violet-500/10 border-violet-500/20 text-violet-500',
        slate: 'bg-slate-800 border-slate-700 text-slate-400',
        amber: 'bg-amber-500/10 border-amber-500/20 text-amber-500'
    };
    
    const colorStyles = colorMap[color as string] || colorMap['slate'];

    return (
        <div className={`rounded-3xl p-6 ${primary ? `border ${colorStyles}` : 'bg-[#1e293b]/50 border border-slate-800'}`}>
            <div className="flex items-center justify-between mb-4">
                <h3 className={`text-xs font-black uppercase tracking-widest ${primary ? '' : 'text-slate-400'}`}>{title}</h3>
                {icon && <div className={`${primary ? '' : colorStyles} p-2 rounded-xl`}>{icon}</div>}
            </div>
            <p className={`text-4xl lg:text-5xl font-black tracking-tighter mb-2 ${primary ? '' : 'text-white'}`}>{value}</p>
            <p className={`text-xs font-bold ${primary ? 'opacity-80' : 'text-slate-500'}`}>{subtitle}</p>
        </div>
    );
}

