import { getParkingLotById } from '@/app/actions/parking';
import { getParkingHistory, getAnalyticsData } from '@/app/actions/dashboard';
import Link from 'next/link';
import { ArrowLeft, Clock, Car, Bike, MapPin, AlertCircle, History } from 'lucide-react';
import LiveSessionTable from '../../components/LiveSessionTable';
import SettingsPanel from '../../components/SettingsPanel';
import AnalystView from '../../components/AnalystView';
import HistoryTable from '../../components/HistoryTable';

interface PageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
}

export default async function ParkingDetailPage(props: PageProps) {
  const params = await props.params;
  const searchParams = await props.searchParams;
  const { id } = params;
  const tab = searchParams?.tab || 'overview';

  const result = await getParkingLotById(id);

  if (!result.success || !result.data) {
    return (
      <div className="p-8 text-center">
        <div className="bg-red-50 text-red-600 p-4 rounded-xl inline-flex items-center gap-2">
           <AlertCircle size={20} />
           <span>Parking lot not found or failed to load.</span>
        </div>
        <div className="mt-4">
            <Link href="/dashboard" className="text-blue-600 hover:underline">Return to Dashboard</Link>
        </div>
      </div>
    );
  }

  const lot = result.data;
  const occupancyPercentage = Math.round((lot.occupiedSlots / lot.totalSlots) * 100);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <Link href="/dashboard" className="inline-flex items-center text-slate-500 hover:text-slate-800 mb-4 transition-colors">
          <ArrowLeft size={16} className="mr-2" />
          Back to Dashboard
        </Link>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 flex items-center gap-2">
              {lot.name}
              <span className={`px-2 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                lot.occupiedSlots < lot.totalSlots ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
              }`}>
                {lot.occupiedSlots < lot.totalSlots ? 'Open' : 'Full'}
              </span>
            </h1>
            <p className="text-slate-500 flex items-center gap-1 mt-1">
              <MapPin size={14} /> {lot.location} {lot.parkingArea && <span> • {lot.parkingArea}</span>}
            </p>
          </div>
          <div className="flex gap-3">
             <div className="bg-white px-4 py-2 rounded-xl border border-slate-200 shadow-sm">
                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1 flex items-center gap-1">
                  <Car size={10} /> Car
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="font-black text-slate-900 leading-none">₹{lot.carRate}</span>
                  <span className="text-[10px] font-bold text-slate-400">/ {lot.carSlots} slots</span>
                </div>
             </div>
             <div className="bg-white px-4 py-2 rounded-xl border border-slate-200 shadow-sm">
                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1 flex items-center gap-1">
                  <Bike size={10} /> Bike
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="font-black text-slate-900 leading-none">₹{lot.bikeRate}</span>
                  <span className="text-[10px] font-bold text-slate-400">/ {lot.bikeSlots} slots</span>
                </div>
             </div>
          </div>
        </div>
      </div>

       {/* Tabs */}
       <div className="border-b border-slate-200">
        <nav className="-mb-px flex space-x-8">
          {['overview', 'history', 'analytics', 'settings'].map((t) => (
            <Link
              key={t}
              href={`/dashboard/parking/${id}?tab=${t}`}
              className={`
                whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm capitalize transition-colors
                ${tab === t
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
                }
              `}
            >
              {t}
            </Link>
          ))}
        </nav>
      </div>

      {/* Content */}
      <div className="min-h-[400px]">
        {tab === 'overview' && (
            <div className="space-y-6">
                 {/* Live Status Card */}
                 <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                    <h3 className="text-lg font-bold text-slate-800 mb-6 flex items-center gap-2">
                        <Clock size={20} className="text-indigo-500" />
                        Live Occupancy
                    </h3>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div>
                            <div className="flex items-center justify-between mb-2">
                                <div className="flex items-center gap-2 text-sm font-bold text-slate-600">
                                    <Car size={16} className="text-indigo-500" />
                                    <span>CAR SLOTS</span>
                                </div>
                                <span className="text-xs font-bold text-slate-400">{Math.round(((lot.carOccupied || 0) / (lot.carSlots || 1)) * 100)}%</span>
                            </div>
                            <div className="flex items-baseline gap-2 mb-3">
                                <span className="text-4xl font-black text-slate-900">{lot.carSlots - (lot.carOccupied || 0)}</span>
                                <span className="text-sm font-bold text-slate-400 uppercase">Available</span>
                            </div>
                            <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                                <div 
                                    className="h-full bg-indigo-500 transition-all duration-1000"
                                    style={{ width: `${Math.min(((lot.carOccupied || 0) / (lot.carSlots || 1)) * 100, 100)}%` }}
                                />
                            </div>
                        </div>

                        <div>
                            <div className="flex items-center justify-between mb-2">
                                <div className="flex items-center gap-2 text-sm font-bold text-slate-600">
                                    <Bike size={16} className="text-purple-500" />
                                    <span>BIKE SLOTS</span>
                                </div>
                                <span className="text-xs font-bold text-slate-400">{Math.round(((lot.bikeOccupied || 0) / (lot.bikeSlots || 1)) * 100)}%</span>
                            </div>
                            <div className="flex items-baseline gap-2 mb-3">
                                <span className="text-4xl font-black text-slate-900">{lot.bikeSlots - (lot.bikeOccupied || 0)}</span>
                                <span className="text-sm font-bold text-slate-400 uppercase">Available</span>
                            </div>
                            <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                                <div 
                                    className="h-full bg-purple-500 transition-all duration-1000"
                                    style={{ width: `${Math.min(((lot.bikeOccupied || 0) / (lot.bikeSlots || 1)) * 100, 100)}%` }}
                                />
                            </div>
                        </div>
                    </div>
                 </div>

                 {/* Active Sessions */}
                 <div>
                    <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                        <Car size={20} className="text-emerald-500" />
                        Current Vehicles
                    </h3>
                    <LiveSessionTable sessions={lot.sessions || []} />
                 </div>
            </div>
        )}

        {tab === 'history' && (
          <HistoryTab lotId={id} />
        )}
        
        {tab === 'analytics' && (
             <AnalyticsTab lotId={id} lotName={lot.name} />
        )}

        {tab === 'settings' && (
             <SettingsPanel lot={lot} />
        )}
      </div>
    </div>
  );
}

// History Tab Component
async function HistoryTab({ lotId }: { lotId: string }) {
  const historyResult = await getParkingHistory(lotId);
  
  if (!historyResult.success || !historyResult.data) {
    return (
      <div className="bg-yellow-50 text-yellow-700 p-4 rounded-xl">
        No history available or failed to load.
      </div>
    );
  }

  return (
    <HistoryTable sessions={historyResult.data} />
  );
}

// Analytics Tab Component
async function AnalyticsTab({ lotId, lotName }: { lotId: string, lotName: string }) {
  const analyticsResult = await getAnalyticsData(lotId);
  
  // Also get the current active sessions to show the "Active Now" KPI correctly
  const result = await getParkingLotById(lotId);
  const activeSessions = result.success && result.data ? result.data.sessions : [];

  if (!analyticsResult.success || !analyticsResult.data) {
    return (
      <div className="bg-yellow-50 text-yellow-700 p-4 rounded-xl">
        No analytical data available or failed to load.
      </div>
    );
  }

  // Merge active and history for the view (AnalystView handles status filtering)
  const combinedData = [...(activeSessions || []), ...(analyticsResult.data || [])];

  return (
    <AnalystView data={combinedData} lotName={lotName} />
  );
}
