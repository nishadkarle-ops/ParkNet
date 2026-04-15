'use client';

import React, { useState } from 'react';
import { updateLotSettings } from '@/app/actions/parking';
import { Save } from 'lucide-react';

import { ParkingLot } from '@/lib/types';

interface SettingsPanelProps {
  lot: ParkingLot;
}

export default function SettingsPanel({ lot }: SettingsPanelProps) {
  const [buffer, setBuffer] = useState(lot.bufferMinutes || 5);
  const [grace, setGrace] = useState(lot.gracePeriod || 0);
  const [carRate, setCarRate] = useState(lot.carRate || 0);
  const [bikeRate, setBikeRate] = useState(lot.bikeRate || 0);
  const [carSlots, setCarSlots] = useState(lot.carSlots || 0);
  const [bikeSlots, setBikeSlots] = useState(lot.bikeSlots || 0);
  const [parkingArea, setParkingArea] = useState(lot.parkingArea || '');
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState('');

  const handleSave = async () => {
    setIsSaving(true);
    setMessage('');
    
    const result = await updateLotSettings(lot.id, {
        bufferMinutes: buffer,
        gracePeriod: grace,
        carRate,
        bikeRate,
        carSlots,
        bikeSlots,
        parkingArea
    });

    if (result.success) {
        setMessage('Settings saved successfully!');
    } else {
        setMessage('Error: ' + result.error);
    }
    
    setIsSaving(false);
    
    // Clear message after 3 seconds
    setTimeout(() => setMessage(''), 3000);
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
      <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center">
        Settings for {lot.name}
      </h3>
      
      <div className="space-y-6">
        {/* Pricing Logic */}
        <div>
            <h4 className="text-sm font-semibold text-slate-700 uppercase tracking-wide mb-2">Billing Logic</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-slate-50 p-4 rounded-xl border border-slate-100">
                <div className="md:col-span-2 font-bold text-indigo-600 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-indigo-500"></span>
                    CAR SETTINGS
                </div>
                <div>
                    <label className="block text-sm text-slate-600 mb-1 font-semibold">Car Slots</label>
                    <input 
                        type="number" 
                        value={carSlots}
                        onChange={(e) => setCarSlots(parseInt(e.target.value) || 0)}
                        className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500"
                    />
                </div>
                <div>
                    <label className="block text-sm text-slate-600 mb-1 font-semibold">Car Rate (₹/hr)</label>
                    <input 
                        type="number" 
                        value={carRate}
                        onChange={(e) => setCarRate(parseFloat(e.target.value) || 0)}
                        className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500"
                    />
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-slate-50 p-4 rounded-xl border border-slate-100">
                <div className="md:col-span-2 font-bold text-purple-600 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-purple-500"></span>
                    BIKE SETTINGS
                </div>
                <div>
                    <label className="block text-sm text-slate-600 mb-1 font-semibold">Bike Slots</label>
                    <input 
                        type="number" 
                        value={bikeSlots}
                        onChange={(e) => setBikeSlots(parseInt(e.target.value) || 0)}
                        className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-purple-500"
                    />
                </div>
                <div>
                    <label className="block text-sm text-slate-600 mb-1 font-semibold">Bike Rate (₹/hr)</label>
                    <input 
                        type="number" 
                        value={bikeRate}
                        onChange={(e) => setBikeRate(parseFloat(e.target.value) || 0)}
                        className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-purple-500"
                    />
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1 uppercase tracking-tight">Entry Buffer (Minutes)</label>
                    <input 
                        type="number" 
                        value={buffer}
                        onChange={(e) => setBuffer(parseInt(e.target.value) || 0)}
                        className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
                    />
                </div>
                <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1 uppercase tracking-tight">Grace Period (Minutes)</label>
                    <input 
                        type="number" 
                        value={grace}
                        onChange={(e) => setGrace(parseInt(e.target.value) || 0)}
                        className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
                    />
                </div>
            </div>

            <div className="pt-2">
                <label className="block text-sm font-semibold text-slate-700 mb-1 uppercase tracking-tight">Parking Area / Zone</label>
                <input 
                    type="text" 
                    value={parkingArea}
                    onChange={(e) => setParkingArea(e.target.value)}
                    placeholder="e.g. Basement 1, Row B"
                    className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
                />
            </div>
        </div>

        {/* Hardware Status Info */}
        <div className="pt-4 border-t border-slate-100">
            <h4 className="text-sm font-semibold text-slate-700 uppercase tracking-wide mb-2">Hardware Status</h4>
            <div className="flex items-center text-sm text-slate-600">
                <span className="w-32">Camera ID:</span>
                <span className="font-mono bg-slate-100 px-2 py-1 rounded">CAM-{lot.id.substring(0,8)}</span>
            </div>
            <div className="flex items-center text-sm text-slate-600 mt-2">
                <span className="w-32">Last Heartbeat:</span>
                <span>{lot.lastHeartbeat ? new Date(lot.lastHeartbeat).toLocaleString() : 'Never'}</span>
            </div>
        </div>
        
        {/* Save Button */}
        <div className="pt-4 mt-2 flex items-center justify-between">
            <div className={`text-sm ${message.includes('Error') ? 'text-red-600' : 'text-green-600'}`}>
                {message}
            </div>
            <button 
                onClick={handleSave}
                disabled={isSaving}
                className="flex items-center bg-slate-800 hover:bg-slate-900 text-white px-4 py-2 rounded-md transition-colors disabled:opacity-50"
            >
                <Save size={18} className="mr-2" />
                {isSaving ? 'Saving...' : 'Save Changes'}
            </button>
        </div>
      </div>
    </div>
  );
}
