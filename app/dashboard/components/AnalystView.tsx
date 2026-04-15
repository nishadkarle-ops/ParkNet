'use client';

import React, { useMemo } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { DollarSign, Activity, Users, Clock, LucideIcon } from 'lucide-react';
import { ParkingSession } from '@/lib/types';

interface AnalystViewProps {
  data: ParkingSession[];
  lotName?: string;
}

interface RevenueDataPoint {
  date: string;
  revenue: number;
}

interface OccupancyDataPoint {
  hour: string;
  occupancy: number; // Using entry count as proxy for demand
}

interface StatCardProps {
  icon: LucideIcon;
  label: string;
  value: string;
  color: string;
  bg: string;
}

export default function AnalystView({ data, lotName = "Overall" }: AnalystViewProps) {
  
  // Process Real Data
  const { revenueData, occupancyHourData, stats } = useMemo(() => {
    const now = new Date();
    const last7Days = new Array(7).fill(0).map((_, i) => {
        const d = new Date();
        d.setDate(d.getDate() - (6 - i));
        return d.toLocaleDateString('en-US', { weekday: 'short' });
    });

    const revenueMap: Record<string, number> = {};
    last7Days.forEach(d => revenueMap[d] = 0);

    const hourMap: Record<string, number> = {};
    for(let i=0; i<24; i+=2) hourMap[i.toString().padStart(2, '0') + ':00'] = 0;

    let totalRevenue = 0;
    let totalDurationMinutes = 0;
    let completedSessions = 0;
    
    // Top customers map
    const customerMap: Record<string, { count: number, spend: number, lastSeen: Date }> = {};

    data.forEach(session => {
        // Stats Logic
        if (session.status === 'COMPLETED' && session.totalCharge) {
            totalRevenue += session.totalCharge;
            if (session.exitTime && session.entryTime) {
                const dur = (new Date(session.exitTime).getTime() - new Date(session.entryTime).getTime()) / 60000;
                totalDurationMinutes += dur;
                completedSessions++;
            }
        }

        // Revenue Chart Logic (Last 7 Days)
        if (session.exitTime) {
            const exitDate = new Date(session.exitTime);
            // Check if within last 7 days
            const diffTime = Math.abs(now.getTime() - exitDate.getTime());
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
            if (diffDays <= 7) {
                 const dayKey = exitDate.toLocaleDateString('en-US', { weekday: 'short' });
                 if (revenueMap[dayKey] !== undefined) {
                     revenueMap[dayKey] += session.totalCharge || 0;
                 }
            }
        }

        // Occupancy/Peak Hour Logic (Based on Entry Time)
        const entryDate = new Date(session.entryTime);
        const hour = entryDate.getHours();
        // Bucket into 2-hour intervals for cleaner chart
        const bucket = Math.floor(hour / 2) * 2;
        const hourKey = bucket.toString().padStart(2, '0') + ':00';
        if (hourMap[hourKey] !== undefined) {
            hourMap[hourKey]++;
        }

        // Customer Logic
        if (!customerMap[session.plateNumber]) {
            customerMap[session.plateNumber] = { count: 0, spend: 0, lastSeen: new Date(0) };
        }
        const cust = customerMap[session.plateNumber];
        cust.count++;
        cust.spend += session.totalCharge || 0;
        const sTime = session.exitTime ? new Date(session.exitTime) : new Date(session.entryTime);
        if (sTime > cust.lastSeen) cust.lastSeen = sTime;
    });

    // Format for Recharts
    const chartRevenue = last7Days.map(day => ({ date: day, revenue: revenueMap[day] }));
    const chartOccupancy = Object.keys(hourMap).sort().map(h => ({ hour: h, occupancy: hourMap[h] }));

    // Top Customers
    const topCustomers = Object.entries(customerMap)
        .sort(([, a], [, b]) => b.count - a.count)
        .slice(0, 5)
        .map(([plate, info]) => ({ plate, ...info }));

    const avgDuration = completedSessions > 0 ? Math.round(totalDurationMinutes / completedSessions) : 0;
    const avgDurStr = `${Math.floor(avgDuration / 60)}h ${avgDuration % 60}m`;

    return {
        revenueData: chartRevenue,
        occupancyHourData: chartOccupancy,
        stats: {
            totalRevenue,
            totalSessions: data.length,
            avgDuration: avgDurStr,
            topCustomers
        }
    };
  }, [data]);

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <StatCard icon={DollarSign} label="Revenue (Total)" value={`₹${stats.totalRevenue.toFixed(0)}`} color="text-green-600" bg="bg-green-100" />
          <StatCard icon={Activity} label="Active Now" value={data.filter(s => s.status === 'ACTIVE').length.toString()} color="text-blue-600" bg="bg-blue-100" />
          <StatCard icon={Users} label="Total Sessions" value={stats.totalSessions.toString()} color="text-purple-600" bg="bg-purple-100" />
          <StatCard icon={Clock} label="Avg Duration" value={stats.avgDuration} color="text-orange-600" bg="bg-orange-100" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Revenue Trends */}
          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
              <h3 className="text-lg font-bold text-slate-800 mb-4">Revenue Trend (7 Days)</h3>
              <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={revenueData}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                          <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} dy={10} />
                          <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                          <Tooltip 
                            contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}} 
                            cursor={{stroke: '#cbd5e1', strokeWidth: 1}}
                          />
                          <Line type="monotone" dataKey="revenue" stroke="#2563eb" strokeWidth={3} dot={{r: 4, fill: '#2563eb', strokeWidth: 2, stroke: '#fff'}} />
                      </LineChart>
                  </ResponsiveContainer>
              </div>
          </div>

          {/* Peak Hours */}
          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
              <h3 className="text-lg font-bold text-slate-800 mb-4">Demand by Hour</h3>
              <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={occupancyHourData}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                          <XAxis dataKey="hour" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} dy={10} />
                          <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                          <Tooltip 
                            cursor={{fill: '#f1f5f9'}}
                            contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}} 
                          />
                          <Bar dataKey="occupancy" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                      </BarChart>
                  </ResponsiveContainer>
              </div>
          </div>
      </div>
      
       {/* Top Customers Table */}
       <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
           <div className="px-6 py-4 border-b border-slate-100">
               <h3 className="text-lg font-bold text-slate-800">Top Frequent Customers</h3>
           </div>
           <table className="min-w-full divide-y divide-slate-200">
               <thead className="bg-slate-50">
                   <tr>
                       <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Plate</th>
                       <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Sessions</th>
                       <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Total Spend</th>
                       <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Last Seen</th>
                   </tr>
               </thead>
               <tbody className="divide-y divide-slate-200">
                   {stats.topCustomers.length > 0 ? stats.topCustomers.map((cust, i) => (
                       <tr key={i}>
                           <td className="px-6 py-4 font-mono text-sm font-bold text-slate-700">{cust.plate}</td>
                           <td className="px-6 py-4 text-sm text-slate-600">{cust.count}</td>
                           <td className="px-6 py-4 text-sm text-slate-600">₹{cust.spend.toFixed(2)}</td>
                           <td className="px-6 py-4 text-sm text-slate-500">{cust.lastSeen.toLocaleDateString()}</td>
                       </tr>
                   )) : (
                       <tr>
                           <td colSpan={4} className="px-6 py-8 text-center text-slate-400">No data available yet</td>
                       </tr>
                   )}
               </tbody>
           </table>
       </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, color, bg }: StatCardProps) {
    return (
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex items-center">
            <div className={`p-3 rounded-full ${bg} ${color} mr-4`}>
                <Icon size={24} />
            </div>
            <div>
                <p className="text-sm text-slate-500">{label}</p>
                <p className="text-2xl font-bold text-slate-800">{value}</p>
            </div>
        </div>
    );
}
