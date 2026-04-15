'use client';

import React, { useState } from 'react';
import { updateLotSettings, trashParkingLot } from '@/app/actions/parking';
import { Save, Trash2, AlertTriangle, X, Car, Bike } from 'lucide-react';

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
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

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

  const handleDelete = async () => {
    setIsSaving(true);
    const res = await trashParkingLot(lot.id);
    if (res.success) {
      window.location.href = '/dashboard';
    } else {
      setMessage('Delete error: ' + res.error);
      setShowDeleteConfirm(false);
    }
    setIsSaving(false);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center">
          Settings for {lot.name}
        </h3>
        
        <div className="space-y-6">
          {/* Pricing Logic */}
          <div>
              <h4 className="text-sm font-semibold text-slate-700 uppercase tracking-wide mb-2">Billing Logic</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-slate-50 p-4 rounded-xl border border-slate-100 mb-4">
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
                          className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 font-medium"
                      />
                  </div>
                  <div>
                      <label className="block text-sm text-slate-600 mb-1 font-semibold">Car Rate (₹/hr)</label>
                      <input 
                          type="number" 
                          value={carRate}
                          onChange={(e) => setCarRate(parseFloat(e.target.value) || 0)}
                          className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 font-medium"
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
                          className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-purple-500 font-medium"
                      />
                  </div>
                  <div>
                      <label className="block text-sm text-slate-600 mb-1 font-semibold">Bike Rate (₹/hr)</label>
                      <input 
                          type="number" 
                          value={bikeRate}
                          onChange={(e) => setBikeRate(parseFloat(e.target.value) || 0)}
                          className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-purple-500 font-medium"
                      />
                  </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
                  <div>
                      <label className="block text-sm font-semibold text-slate-700 mb-1 uppercase tracking-tight text-[10px]">Entry Buffer (Minutes)</label>
                      <input 
                          type="number" 
                          value={buffer}
                          onChange={(e) => setBuffer(parseInt(e.target.value) || 0)}
                          className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
                      />
                  </div>
                  <div>
                      <label className="block text-sm font-semibold text-slate-700 mb-1 uppercase tracking-tight text-[10px]">Grace Period (Minutes)</label>
                      <input 
                          type="number" 
                          value={grace}
                          onChange={(e) => setGrace(parseInt(e.target.value) || 0)}
                          className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
                      />
                  </div>
              </div>

              <div className="pt-4">
                  <label className="block text-sm font-semibold text-slate-700 mb-1 uppercase tracking-tight text-[10px]">Parking Area / Zone</label>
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
              <h4 className="text-sm font-semibold text-slate-700 uppercase tracking-wide mb-2">Hardware Info</h4>
              <div className="flex items-center text-sm text-slate-600">
                  <span className="w-32">Camera ID:</span>
                  <span className="font-mono bg-slate-100 px-2 py-0.5 rounded text-xs select-all">CAM-{lot.id.substring(0,8).toUpperCase()}</span>
              </div>
          </div>
          
          {/* Save Button */}
          <div className="pt-4 mt-2 flex items-center justify-between border-t border-slate-100">
              <div className={`text-sm font-bold ${message.includes('Error') || message.includes('error') ? 'text-red-500' : 'text-emerald-600'}`}>
                  {message}
              </div>
              <button 
                  onClick={handleSave}
                  disabled={isSaving}
                  className="flex items-center bg-slate-900 hover:bg-black text-white px-6 py-2.5 rounded-xl transition-all disabled:opacity-50 font-bold active:scale-95 shadow-lg shadow-black/10"
              >
                  <Save size={18} className="mr-2" />
                  {isSaving ? 'Saving...' : 'Save Changes'}
              </button>
          </div>
        </div>
      </div>

      {/* Danger Zone */}
      <div className="bg-white rounded-xl shadow-sm border border-rose-100 overflow-hidden">
        <div className="bg-rose-50 px-6 py-4 border-b border-rose-100 flex items-center gap-3">
          <AlertTriangle className="text-rose-600" size={20} />
          <h3 className="text-lg font-bold text-rose-900">Danger Zone</h3>
        </div>
        <div className="p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <p className="font-bold text-slate-900">Archive Parking Lot</p>
              <p className="text-sm text-slate-500 mt-1">
                Removing this lot will stop all new bookings. Existing sessions will remain for history.
                This lot will be moved to the Trash and can only be recovered by an Administrator.
              </p>
            </div>
            {!showDeleteConfirm ? (
              <button 
                onClick={() => setShowDeleteConfirm(true)}
                className="flex items-center justify-center gap-2 px-6 py-2.5 bg-white border-2 border-rose-200 text-rose-600 hover:bg-rose-50 font-bold rounded-xl transition-all active:scale-95"
              >
                <Trash2 size={18} />
                <span>Delete Asset</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                 <button 
                  onClick={handleDelete}
                  disabled={isSaving}
                  className="flex items-center justify-center gap-2 px-6 py-2.5 bg-rose-600 text-white hover:bg-rose-700 font-bold rounded-xl shadow-lg shadow-rose-500/20 transition-all active:scale-95"
                >
                  {isSaving ? 'Processing...' : 'Confirm Deletion'}
                </button>
                 <button 
                  onClick={() => setShowDeleteConfirm(false)}
                  className="p-2.5 text-slate-400 hover:text-slate-600 transition-colors"
                >
                  <X size={20} />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
