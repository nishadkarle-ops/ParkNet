'use client';

import { useEffect, useState } from 'react';
import { getCustomerProfile, logoutCustomer, uploadProfilePicture, updateCustomerPassword } from '@/app/actions/customer';
import { getCustomerBookings, cancelBooking } from '@/app/actions/booking';
import { Customer, CustomerBooking } from '@/lib/types';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { Calendar, Clock, Car, ChevronRight, XCircle, User, LogOut, Upload, Camera, History as HistoryIcon, Navigation, ShieldCheck, Lock } from 'lucide-react';

export default function CustomerDashboard() {
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [bookings, setBookings] = useState<CustomerBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [showSecurity, setShowSecurity] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [passwordData, setPasswordData] = useState({ oldPassword: '', newPassword: '', confirm: '' });
  const [securityMessage, setSecurityMessage] = useState('');

  const fetchData = async () => {
    setLoading(true);
    const [profileRes, bookingsRes] = await Promise.all([
      getCustomerProfile(),
      getCustomerBookings()
    ]);

    if (profileRes.success && profileRes.data) {
      setCustomer(profileRes.data);
    }
    
    if (bookingsRes.success && bookingsRes.data) {
      setBookings(bookingsRes.data);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCancel = async (id: string) => {
    if (confirm('Are you sure you want to cancel this booking?')) {
      const res = await cancelBooking(id);
      if (res.success) {
        fetchData();
      } else {
        alert(res.error);
      }
    }
  };

  const handleSignOut = async () => {
    await logoutCustomer();
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      alert('Image size should be less than 2MB');
      return;
    }

    setUploading(true);
    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64String = reader.result as string;
      const res = await uploadProfilePicture(base64String);
      if (res.success) {
        setCustomer(prev => prev ? { ...prev, profilePicture: base64String } : null);
      } else {
        alert(res.error);
      }
      setUploading(false);
    };
    reader.readAsDataURL(file);
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordData.newPassword !== passwordData.confirm) {
      setSecurityMessage('Error: New passwords do not match');
      return;
    }
    setUploading(true);
    const res = await updateCustomerPassword({ 
      oldPassword: passwordData.oldPassword, 
      newPassword: passwordData.newPassword 
    });
    if (res.success) {
      setSecurityMessage('Password updated successfully!');
      setPasswordData({ oldPassword: '', newPassword: '', confirm: '' });
      setTimeout(() => setSecurityMessage(''), 3000);
    } else {
      setSecurityMessage('Error: ' + res.error);
    }
    setUploading(false);
  };

  if (loading) {
    return (
      <div className="flex-1 min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600"></div>
      </div>
    );
  }

  const activeBookings = bookings.filter(b => b.status === 'BOOKED' || b.status === 'ACTIVE');
  const totalSpent = bookings.filter(b => b.status === 'COMPLETED').reduce((sum, b) => sum + b.totalCharge, 0);

  return (
    <div className="p-4 sm:p-8 max-w-6xl mx-auto space-y-8">
      {/* Welcome Header */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 border-b border-slate-100 pb-8">
        <div className="flex items-center gap-5">
           <div className="relative group">
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 p-0.5 shadow-lg relative overflow-hidden group-hover:scale-105 transition-transform duration-300">
                {customer?.profilePicture ? (
                  <img src={customer.profilePicture} alt="Profile" className="w-full h-full object-cover rounded-[14px]" />
                ) : (
                  <div className="w-full h-full bg-white rounded-[14px] flex items-center justify-center text-emerald-600">
                    <User className="w-10 h-10" />
                  </div>
                )}
                {uploading && (
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center rounded-[14px]">
                    <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  </div>
                )}
                <label className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer rounded-[14px]">
                  <Camera className="w-6 h-6 text-white" />
                  <input type="file" className="hidden" accept="image/*" onChange={handleImageUpload} disabled={uploading} />
                </label>
              </div>
              <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-emerald-500 border-2 border-white rounded-full flex items-center justify-center text-white scale-75">
                <Upload className="w-3 h-3" />
              </div>
           </div>

          <div>
            <h1 className="text-3xl font-black text-slate-900 tracking-tight">
              Hello, {customer?.name.split(' ')[0] || 'Guest'}!
            </h1>
            <p className="text-slate-500 font-medium mt-1 flex items-center gap-2">
              <span className="inline-block w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
              {customer?.email}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowSecurity(!showSecurity)}
            className={`inline-flex items-center gap-2 px-5 py-3 rounded-xl font-bold transition-all active:scale-95 text-sm ${showSecurity ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/20' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
          >
            <ShieldCheck className="w-4 h-4" />
            Security
          </button>
          <Link
            href="/customer/search"
            className="inline-flex items-center gap-2 px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-lg shadow-emerald-600/20 active:scale-95 transition-all text-sm"
          >
            <Car className="w-4 h-4" />
            Book New Spot
          </Link>
          <button
            onClick={handleSignOut}
            className="inline-flex items-center gap-2 px-5 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition-all active:scale-95 text-sm"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </header>

      <AnimatePresence>
        {showSecurity && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <h3 className="text-xl font-bold text-slate-900 mb-4 pb-2 border-b border-slate-50 flex items-center gap-2">
                <Lock className="text-emerald-600" size={20} /> Update Password
              </h3>
              <form onSubmit={handlePasswordChange} className="max-w-md space-y-4">
                {securityMessage && (
                  <div className={`p-3 rounded-xl text-xs font-bold ${securityMessage.includes('Error') ? 'bg-red-50 text-red-600 border border-red-100' : 'bg-emerald-50 text-emerald-600 border border-emerald-100'}`}>
                    {securityMessage}
                  </div>
                )}
                <div className="space-y-1">
                  <label className="text-xs font-black text-slate-500 uppercase tracking-widest ml-1">Current Password</label>
                  <input 
                    type="password" 
                    required
                    value={passwordData.oldPassword}
                    onChange={e => setPasswordData({...passwordData, oldPassword: e.target.value})}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all font-bold text-slate-700"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-black text-slate-500 uppercase tracking-widest ml-1">New Password</label>
                  <input 
                    type="password" 
                    required
                    value={passwordData.newPassword}
                    onChange={e => setPasswordData({...passwordData, newPassword: e.target.value})}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all font-bold text-slate-700"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-black text-slate-500 uppercase tracking-widest ml-1">Confirm New Password</label>
                  <input 
                    type="password" 
                    required
                    value={passwordData.confirm}
                    onChange={e => setPasswordData({...passwordData, confirm: e.target.value})}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all font-bold text-slate-700"
                  />
                </div>
                <button
                  type="submit"
                  disabled={uploading}
                  className="px-6 py-2.5 bg-slate-900 hover:bg-black text-white font-bold rounded-xl transition-all shadow-lg shadow-black/10 active:scale-95 disabled:opacity-50"
                >
                  Update Credentials
                </button>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-blue-100 text-blue-600 rounded-xl">
              <Calendar className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-500 uppercase">Total Bookings</p>
              <p className="text-2xl font-black text-slate-900">{bookings.length}</p>
            </div>
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-emerald-100 text-emerald-600 rounded-xl">
              <Clock className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-500 uppercase">Active/Upcoming</p>
              <p className="text-2xl font-black text-slate-900">{activeBookings.length}</p>
            </div>
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-purple-100 text-purple-600 rounded-xl">
              <Car className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-500 uppercase">Total Spent</p>
              <p className="text-2xl font-black text-slate-900">₹{totalSpent}</p>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Active Bookings Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-slate-900 border-b border-emerald-500 pb-1">Current Reservations</h2>
          {activeBookings.length > 0 && (
            <Link href="/customer/bookings" className="text-sm font-bold text-emerald-600 hover:text-emerald-700">View All</Link>
          )}
        </div>

        {activeBookings.length === 0 ? (
          <div className="bg-white border border-slate-200 border-dashed rounded-2xl p-12 text-center">
            <p className="text-slate-500 font-medium mb-4">You have no active parking reservations.</p>
            <Link href="/customer/search" className="text-emerald-600 font-bold hover:underline">Find a spot now</Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {activeBookings.slice(0, 4).map((booking, i) => (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.1 }}
                key={booking.id}
                className="bg-white border border-emerald-200 rounded-2xl p-5 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden group"
              >
                <div className="absolute top-0 left-0 w-1.5 h-full bg-emerald-500"></div>
                
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <span className="inline-block px-2.5 py-1 bg-emerald-100 text-emerald-700 text-xs font-bold rounded-md mb-2">
                      {booking.status}
                    </span>
                    <h3 className="font-bold text-slate-900">{booking.parkingLotName || 'Parking Lot'}</h3>
                    <p className="text-sm text-slate-500">
                        {booking.parkingLotLocation || 'Location unavailable'}
                        {booking.parkingArea && <span className="font-bold text-emerald-600"> • {booking.parkingArea}</span>}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-black text-slate-900">₹{booking.totalCharge}</p>
                    <p className="text-xs text-slate-500">{booking.duration} hr(s)</p>
                  </div>
                </div>

                <div className="bg-slate-50 rounded-xl p-3 flex flex-col gap-2 border border-slate-100">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-500 font-medium flex items-center gap-1.5"><Car className="w-3.5 h-3.5"/> Vehicle</span>
                    <span className="font-bold text-slate-800 bg-white px-2 py-0.5 rounded border border-slate-200">{booking.vehiclePlate}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-500 font-medium flex items-center gap-1.5"><HistoryIcon className="w-3.5 h-3.5"/> Booking ID</span>
                    <span className="font-bold text-slate-800">#{booking.id.toUpperCase()}</span>
                  </div>
                </div>

                <div className="flex gap-2 mt-4 transition-all duration-300">
                  {booking.latitude && booking.longitude && (
                    <a
                      href={`google.navigation:q=${booking.latitude},${booking.longitude}`}
                      className="flex-1 py-2 bg-emerald-50 text-emerald-600 font-bold rounded-lg hover:bg-emerald-100 transition-colors flex items-center justify-center gap-1.5 border border-emerald-100 text-sm"
                    >
                      <Navigation size={14} className="rotate-45" /> Directions
                    </a>
                  )}

                  {booking.status === 'BOOKED' && (
                    <button 
                      onClick={() => handleCancel(booking.id)}
                      className="flex-1 py-2 bg-red-50 text-red-600 font-bold rounded-lg hover:bg-red-100 transition-colors flex items-center justify-center gap-1.5 text-sm"
                    >
                      <XCircle className="w-4 h-4" /> Cancel
                    </button>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
