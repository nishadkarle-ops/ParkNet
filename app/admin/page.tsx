export const dynamic = 'force-dynamic';
import React from 'react';
import { getAdminStats, getAdminAnalytics } from '@/app/actions/admin';
import { logout } from '@/app/actions/auth';
import { 
  Database, 
  Users, 
  UserSquare2, 
  TrendingUp, 
  ArrowUpRight, 
  ShieldCheck, 
  LayoutDashboard,
  Settings,
  Activity,
  ArrowRight,
  PieChart as PieChartIcon,
  Clock,
  Car
} from 'lucide-react';
import Link from 'next/link';

export default async function AdminDashboard() {
  const statsResult = await getAdminStats();
  const analyticsResult = await getAdminAnalytics();
  
  const stats = statsResult.success && statsResult.data ? statsResult.data : {
    totalLots: 0,
    totalSessions: 0,
    totalRevenue: 0,
    totalOwners: 0,
    totalCustomers: 0
  };

  const analytics = analyticsResult.success && analyticsResult.data ? analyticsResult.data : {
    ownerPerformance: [],
    areaUsage: [],
    peakHours: [],
    occupancy: { total: 0, current: 0 }
  };

  const navItems = [
    { 
      title: 'Database Nexus', 
      desc: 'Deep-dive into system tables and raw data', 
      icon: <Database size={24} />, 
      href: '/admin/database',
      color: 'bg-indigo-500',
      shadow: 'shadow-indigo-500/20'
    },
    { 
      title: 'Owner Directory', 
      desc: 'Manage property owners and business accounts', 
      icon: <UserSquare2 size={24} />, 
      href: '/admin/owners',
      color: 'bg-blue-500',
      shadow: 'shadow-blue-500/20'
    },
    { 
      title: 'User Directory', 
      desc: 'Manage platform customers and accounts', 
      icon: <Users size={24} />, 
      href: '/admin/users',
      color: 'bg-violet-500',
      shadow: 'shadow-violet-500/20'
    },
    { 
      title: 'Session Monitor', 
      desc: 'Track all active and past parking bookings', 
      icon: <Clock size={24} />, 
      href: '/admin/bookings',
      color: 'bg-rose-500',
      shadow: 'shadow-rose-500/20'
    },
    { 
      title: 'Advanced Analytics', 
      desc: 'Peak times, revenue trends & behavioral heatmaps', 
      icon: <Activity size={24} />, 
      href: '/admin/analytics',
      color: 'bg-emerald-500',
      shadow: 'shadow-emerald-500/20'
    },
    { 
      title: 'System Settings', 
      desc: 'Configure global parameters and security keys', 
      icon: <Settings size={24} />, 
      href: '/admin/database',
      color: 'bg-amber-500',
      shadow: 'shadow-amber-500/20'
    }
  ];

  return (
    <div className="min-h-screen bg-[#0f172a] text-slate-200">
      {/* Background Decorative Elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none -z-10">
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-indigo-600/5 rounded-full blur-[120px] -translate-y-1/2 translate-x-1/3" />
        <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-blue-600/5 rounded-full blur-[120px] translate-y-1/2 -translate-x-1/3" />
      </div>

      <div className="max-w-7xl mx-auto px-6 py-12">
        {/* Top Navbar Simulation */}
        <div className="flex justify-end mb-8">
            <form action={logout}>
              <button 
                  type="submit"
                  className="text-xs font-black text-slate-500 hover:text-rose-400 transition-colors uppercase tracking-[0.2em] flex items-center gap-2 bg-slate-900/50 px-4 py-2 rounded-xl border border-slate-800"
              >
                  System Logout
              </button>
            </form>
        </div>

        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-2xl bg-indigo-600 flex items-center justify-center shadow-2xl shadow-indigo-600/30">
                <ShieldCheck className="text-white" size={28} />
              </div>
              <div>
                <h1 className="text-3xl font-black text-white tracking-tight">System Admin</h1>
                <p className="text-xs font-bold text-indigo-400 uppercase tracking-[0.2em]">Nexus Command Center</p>
              </div>
            </div>
            <p className="text-slate-400 max-w-md font-medium leading-relaxed">
              Global controller for the ParkNet framework. Real-time observability and governance for all connected property owners.
            </p>
          </div>

          <div className="bg-[#1e293b]/50 border border-slate-800 rounded-2xl p-4 flex items-center gap-6 backdrop-blur-md">
            {(!statsResult.success || !analyticsResult.success) && (
              <div className="text-red-500 font-bold text-xs p-2 bg-red-500/10 rounded">
                ERROR: {statsResult.error || analyticsResult.error}
              </div>
            )}
            <div>
                <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Global Occupancy</p>
                <div className="flex items-center gap-3">
                    <div className="w-24 bg-slate-800 h-1.5 rounded-full overflow-hidden">
                        <div 
                            className="h-full bg-indigo-500 rounded-full" 
                            style={{ width: `${(analytics.occupancy.current / (analytics.occupancy.total || 1)) * 100}%` }} 
                        />
                    </div>
                    <span className="text-sm font-black text-white">{analytics.occupancy.current}/{analytics.occupancy.total}</span>
                </div>
            </div>
            <div className="w-px h-8 bg-slate-800" />
            <div className="flex items-center gap-2 group">
                <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Core Active</span>
            </div>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-16">
          <StatCard title="Total Owners" value={stats.totalOwners} icon={<UserSquare2 size={20} />} trend="+2" color="text-blue-400" />
          <StatCard title="Active Lots" value={stats.totalLots} icon={<Database size={20} />} trend="+1" color="text-indigo-400" />
          <StatCard title="Growth" value={stats.totalCustomers} icon={<Users size={20} />} trend="+12" color="text-violet-400" />
          <StatCard title="Daily Traffic" value={stats.totalSessions} icon={<Activity size={20} />} trend="Peak" color="text-emerald-400" />
          <StatCard title="Revenue" value={`₹${stats.totalRevenue.toLocaleString()}`} icon={<TrendingUp size={20} />} trend="+12%" color="text-amber-400" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Quick Insights List */}
            <div className="lg:col-span-2 space-y-8">
                <div>
                <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-3">
                    <LayoutDashboard className="text-indigo-500" size={22} />
                    Command Modules
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {navItems.map((item, i) => (
                    <Link 
                        key={i}
                        href={item.href}
                        className="group relative overflow-hidden rounded-2xl bg-[#1e293b]/40 border border-slate-800 hover:border-slate-700 transition-all duration-300 p-6 hover:-translate-y-1"
                    >
                        <div className="relative z-10 flex items-center gap-5">
                            <div className={`w-12 h-12 rounded-xl ${item.color} flex items-center justify-center text-white shadow-xl ${item.shadow} group-hover:scale-110 transition-transform duration-300`}>
                                {item.icon}
                            </div>
                            <div className="flex-1">
                                <h3 className="text-base font-bold text-white mb-1">{item.title}</h3>
                                <p className="text-slate-500 text-[11px] font-medium leading-tight">{item.desc}</p>
                            </div>
                            <ArrowRight size={16} className="text-slate-600 group-hover:text-white transition-colors" />
                        </div>
                    </Link>
                    ))}
                </div>
                </div>

                {/* Most Used Areas Snapshot */}
                <div>
                   <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-3">
                    <Activity className="text-emerald-500" size={22} />
                    Area Traffic Snapshot
                  </h2>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {analytics.areaUsage.slice(0, 4).map((area: any, i: number) => (
                        <div key={i} className="bg-slate-900/50 border border-slate-800 rounded-2xl p-4 flex flex-col items-center text-center">
                            <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center text-indigo-400 mb-3">
                                <Car size={16} />
                            </div>
                            <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1 truncate w-full">{area.parkingArea}</p>
                            <p className="text-lg font-black text-white">{area.usageCount}</p>
                            <span className="text-[9px] font-bold text-slate-600">Total Visits</span>
                        </div>
                    ))}
                  </div>
                </div>
            </div>

            {/* Side Pulse - Revenue per Owner */}
            <div className="bg-[#1e293b]/30 backdrop-blur-xl border border-slate-800 rounded-3xl p-6">
                <div className="flex items-center justify-between mb-6">
                    <h3 className="text-sm font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                        <TrendingUp size={14} className="text-emerald-500" />
                        Owner Performance
                    </h3>
                </div>
                <div className="space-y-4">
                    {analytics.ownerPerformance.slice(0, 5).sort((a:any, b:any) => b.totalRevenue - a.totalRevenue).map((owner: any, i: number) => (
                        <div key={i} className="flex items-center justify-between p-3 rounded-xl bg-slate-900/40 border border-slate-800/50">
                            <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-lg bg-indigo-600/20 flex items-center justify-center text-indigo-400 text-xs font-black">
                                    {owner.ownerName.charAt(0).toUpperCase()}
                                </div>
                                <div>
                                    <p className="text-xs font-bold text-white">{owner.ownerName}</p>
                                    <p className="text-[10px] text-slate-500 font-medium">{owner.totalBookings} bookings</p>
                                </div>
                            </div>
                            <p className="text-xs font-black text-emerald-400">₹{owner.totalRevenue.toLocaleString()}</p>
                        </div>
                    ))}
                </div>
                <Link href="/admin/analytics" className="mt-6 w-full py-3 rounded-xl bg-indigo-600/10 hover:bg-indigo-600/20 text-indigo-400 text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-2 transition-all">
                    Full Analytics Suite
                    <ArrowUpRight size={14} />
                </Link>
            </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon, trend, color }: { title: string, value: any, icon: React.ReactNode, trend: string, color: string }) {
  return (
    <div className="bg-[#1e293b]/50 backdrop-blur-xl border border-slate-800 rounded-3xl p-6 hover:border-slate-700 transition-all group overflow-hidden relative">
      <div className={`w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center ${color} mb-4 border border-slate-700/50`}>
        {icon}
      </div>
      <p className="text-xs font-black text-slate-500 uppercase tracking-widest mb-1">{title}</p>
      <div className="flex items-end justify-between">
        <h4 className="text-2xl font-black text-white shrink-0">{value}</h4>
        <div className="flex items-center gap-1 text-[10px] font-bold text-emerald-500 bg-emerald-500/10 px-2 py-1 rounded-lg">
          <ArrowUpRight size={10} />
          {trend}
        </div>
      </div>
    </div>
  );
}
