import React from 'react';
import { getDashboardData, getGlobalAnalyticsData } from '@/app/actions/dashboard';
import LotCard from './components/LotCard';
import LiveSessionTable from './components/LiveSessionTable';
import HistoryTable from './components/HistoryTable';
import AnalystView from './components/AnalystView';
import AccountSettings from './components/AccountSettings';
import { AlertCircle, Plus, Activity } from 'lucide-react';

interface DashboardPageProps {
  searchParams: Promise<{ tab?: string }>;
}

export default async function DashboardPage(props: DashboardPageProps) {
  const searchParams = await props.searchParams;
  const tab = searchParams?.tab || 'operations';
  
  const dashboardResult = await getDashboardData();
  
  if (!dashboardResult.success) {
      return (
          <div className="flex items-center justify-center min-h-[60vh]">
            <div className="text-center">
              <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-rose-100 flex items-center justify-center">
                <AlertCircle className="text-rose-600" size={32} />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-1">Error Loading Dashboard</h3>
              <p className="text-sm text-slate-500">{dashboardResult.error}</p>
            </div>
          </div>
      );
  }

  const { lots: parkingLots, allActiveSessions, allHistorySessions } = dashboardResult.data || { lots: [], allActiveSessions: [], allHistorySessions: [] };

  let content: React.ReactNode;

  if (tab === 'analytics') {
      const analyticsResult = await getGlobalAnalyticsData();
      const analyticsData = analyticsResult.success ? analyticsResult.data || [] : [];
      content = <AnalystView data={analyticsData} lotName="All Parking Lots" />;
  } else if (tab === 'account') {
      content = <AccountSettings />;
  } else {
      content = (
          <div className="space-y-8">
              {/* Parking Lots Grid */}
              <div>
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h2 className="text-xl font-black text-slate-900 tracking-tight">Parking Assets</h2>
                    <p className="text-sm text-slate-500 font-medium mt-1">Real-time occupancy across all locations</p>
                  </div>
                  <a 
                    href="/dashboard/add"
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white font-bold text-sm rounded-xl shadow-lg shadow-indigo-500/30 hover:shadow-xl hover:shadow-indigo-500/40 transition-all duration-200 hover:-translate-y-0.5"
                  >
                    <Plus size={18} />
                    <span>Add Parking</span>
                  </a>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
                    {parkingLots.map(lot => (
                        <LotCard key={lot.id} lot={lot} />
                    ))}
                    {parkingLots.length === 0 && (
                        <div className="col-span-full">
                          <div className="relative overflow-hidden rounded-2xl bg-white/40 backdrop-blur-xl border border-white/20 shadow-lg">
                            <div className="absolute inset-0 bg-gradient-to-br from-slate-50/50 to-transparent" />
                            <div className="relative text-center py-16 px-6">
                              <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-slate-100 flex items-center justify-center">
                                <AlertCircle className="text-slate-400" size={32} />
                              </div>
                              <h3 className="text-lg font-bold text-slate-900 mb-1">No Parking Lots Found</h3>
                              <p className="text-sm text-slate-500 font-medium mb-6">Get started by adding your first parking location</p>
                              <a 
                                href="/dashboard/add"
                                className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white font-bold text-sm rounded-xl shadow-lg shadow-indigo-500/30 transition-all duration-200"
                              >
                                <Plus size={18} />
                                <span>Add Parking Lot</span>
                              </a>
                            </div>
                          </div>
                        </div>
                    )}
                </div>
              </div>

              {/* Live Sessions */}
              <div>
                <div className="flex items-center gap-3 mb-6">
                  <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-600 shadow-lg shadow-emerald-500/30">
                    <Activity className="text-white" size={20} />
                  </div>
                  <div>
                    <h2 className="text-xl font-black text-slate-900 tracking-tight">Live Sessions</h2>
                    <p className="text-sm text-slate-500 font-medium">Active vehicles across all locations</p>
                  </div>
                </div>
                <LiveSessionTable 
                  sessions={allActiveSessions} 
                  showLocation={true}
                />
              </div>

              {/* Recent History */}
              <div className="pt-8 border-t border-slate-200/50">
                <HistoryTable 
                  sessions={allHistorySessions} 
                  title="Global Parking History"
                  showLocation={true}
                />
              </div>
          </div>
      );
  }

  return (
    <div>
      {content}
    </div>
  );
}
