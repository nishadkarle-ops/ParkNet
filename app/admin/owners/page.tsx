'use client';

import React, { useState, useEffect } from 'react';
import { getOwners, addOwner, deleteOwner } from '@/app/actions/admin';
import { 
  Users, 
  UserPlus, 
  Trash2, 
  Mail, 
  Calendar, 
  Shield, 
  Search, 
  X, 
  AlertCircle, 
  CheckCircle2,
  ArrowLeft,
  MoreVertical,
  Phone,
  MapPin
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';

export default function OwnerManagementPage() {
  const [owners, setOwners] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [status, setStatus] = useState<{ type: 'success' | 'error', msg: string } | null>(null);
  const [mounted, setMounted] = useState(false);

  // Form State
  const [formData, setFormData] = useState({ username: '', email: '', password: '', phone: '', address: '' });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setMounted(true);
    loadOwners();
  }, []);

  const loadOwners = async () => {
    setLoading(true);
    const res = await getOwners();
    if (res.success) setOwners(res.data || []);
    setLoading(false);
  };

  const handleAddOwner = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const res = await addOwner(formData);
    if (res.success) {
      setStatus({ type: 'success', msg: 'Owner added successfully' });
      setFormData({ username: '', email: '', password: '', phone: '', address: '' });
      setShowAddModal(false);
      loadOwners();
    } else {
      setStatus({ type: 'error', msg: res.error || 'Failed to add owner' });
    }
    setSubmitting(false);
    setTimeout(() => setStatus(null), 3000);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to remove this owner?')) return;
    const res = await deleteOwner(id);
    if (res.success) {
      setStatus({ type: 'success', msg: 'Owner removed' });
      loadOwners();
    } else {
      setStatus({ type: 'error', msg: res.error || 'Failed to remove owner' });
    }
    setTimeout(() => setStatus(null), 3000);
  };

  const filteredOwners = owners.filter(o => 
    o.username.toLowerCase().includes(searchQuery.toLowerCase()) || 
    o.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    o.phone?.includes(searchQuery) ||
    o.address?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-[#0f172a] text-slate-200 p-6 lg:p-10">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
          <div>
            <Link href="/admin" className="inline-flex items-center text-indigo-400 hover:text-indigo-300 text-sm font-bold mb-4 transition-colors">
              <ArrowLeft size={16} className="mr-2" />
              Back to Nexus
            </Link>
            <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
              <Users className="text-indigo-500" size={32} />
              Owner Directory
            </h1>
            <p className="text-slate-400 font-medium mt-1">Manage platform stakeholders and their administrative access</p>
          </div>

          <button 
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-black rounded-2xl shadow-xl shadow-indigo-600/20 transition-all active:scale-95"
          >
            <UserPlus size={20} />
            Add New Owner
          </button>
        </div>

        {/* Filters & Status */}
        <div className="flex flex-col md:flex-row items-center gap-4 mb-6">
          <div className="relative flex-1 w-full">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
            <input 
              type="text" 
              placeholder="Search by name or email..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full bg-[#1e293b] border border-slate-800 rounded-2xl pl-12 pr-4 py-3.5 focus:ring-2 focus:ring-indigo-600 outline-none transition-all font-medium text-slate-200"
            />
          </div>
          
          <AnimatePresence>
            {status && (
              <motion.div 
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className={`px-4 py-3 rounded-xl flex items-center gap-2 font-bold text-sm ${
                  status.type === 'success' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                }`}
              >
                {status.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
                {status.msg}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Directory Table */}
        <div className="bg-[#1e293b]/50 backdrop-blur-xl border border-slate-800 rounded-3xl overflow-hidden shadow-2xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-800/50">
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Stakeholder</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Contact Info</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Address</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Joined Date</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Authorization</th>
                  <th className="px-6 py-4 text-right"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/50">
                {loading ? (
                  Array(3).fill(0).map((_, i) => (
                    <tr key={i} className="animate-pulse">
                      <td colSpan={5} className="px-6 py-8">
                        <div className="h-4 bg-slate-800 rounded w-full opacity-50" />
                      </td>
                    </tr>
                  ))
                ) : filteredOwners.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-20 text-center">
                      <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-slate-800 mb-4 text-slate-500">
                        <Users size={32} />
                      </div>
                      <p className="text-slate-400 font-bold">No stakeholders found matching your search</p>
                    </td>
                  </tr>
                ) : filteredOwners.map(owner => (
                  <tr key={owner.id} className="hover:bg-indigo-600/5 transition-colors group">
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-blue-600 flex items-center justify-center text-white font-black text-sm shadow-lg shadow-indigo-500/20">
                          {owner.username.charAt(0).toUpperCase()}
                        </div>
                        <span className="font-bold text-white tracking-tight">{owner.username}</span>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-slate-400 text-xs font-medium">
                          <Mail size={12} className="text-slate-500" />
                          {owner.email || 'No email provided'}
                        </div>
                        {owner.phone && (
                          <div className="flex items-center gap-2 text-slate-400 text-xs font-medium">
                            <Phone size={12} className="text-slate-500" />
                            {owner.phone}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-2 text-slate-400 text-xs font-medium max-w-[200px] truncate">
                        <MapPin size={12} className="text-slate-500 shrink-0" />
                        {owner.address || 'Global Account'}
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-2 text-slate-400 text-sm font-medium">
                        <Calendar size={14} className="text-slate-500" />
                        {mounted ? new Date(owner.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '...'}
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-500/10 text-indigo-400 text-[10px] font-black uppercase tracking-wider border border-indigo-500/20">
                        <Shield size={10} />
                        {owner.role}
                      </span>
                    </td>
                    <td className="px-6 py-5 text-right">
                      <button 
                        onClick={() => handleDelete(owner.id)}
                        className="p-2 text-slate-500 hover:text-rose-500 hover:bg-rose-500/10 rounded-xl transition-all opacity-0 group-hover:opacity-100"
                        title="Remove Owner"
                      >
                        <Trash2 size={18} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Add Owner Modal */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm"
              onClick={() => setShowAddModal(false)}
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-lg bg-[#1e293b] rounded-[2rem] border border-slate-700 p-8 shadow-2xl overflow-hidden"
            >
              <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-600/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
              
              <div className="flex items-center justify-between mb-8 relative z-10">
                <h2 className="text-2xl font-black text-white tracking-tight flex items-center gap-3">
                  <UserPlus className="text-indigo-500" size={24} />
                  Authorize New Owner
                </h2>
                <button onClick={() => setShowAddModal(false)} className="p-2 text-slate-500 hover:text-white transition-colors">
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleAddOwner} className="space-y-5 relative z-10">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Username</label>
                  <input 
                    type="text" required
                    placeholder="e.g. city_parking_mgr"
                    value={formData.username}
                    onChange={e => setFormData({...formData, username: e.target.value})}
                    className="w-full bg-slate-900/50 border border-slate-800 rounded-2xl px-4 py-3.5 focus:ring-2 focus:ring-indigo-600 outline-none transition-all font-bold text-white placeholder:text-slate-700"
                  />
                </div>
                
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Email Address</label>
                  <input 
                    type="email" required
                    placeholder="owner@enterprise.com"
                    value={formData.email}
                    onChange={e => setFormData({...formData, email: e.target.value})}
                    className="w-full bg-slate-900/50 border border-slate-800 rounded-2xl px-4 py-3.5 focus:ring-2 focus:ring-indigo-600 outline-none transition-all font-bold text-white placeholder:text-slate-700"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Phone Number</label>
                    <input 
                      type="tel"
                      placeholder="e.g. 9876543210"
                      value={formData.phone}
                      onChange={e => setFormData({...formData, phone: e.target.value})}
                      className="w-full bg-slate-900/50 border border-slate-800 rounded-2xl px-4 py-3.5 focus:ring-2 focus:ring-indigo-600 outline-none transition-all font-bold text-white placeholder:text-slate-700"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Address / Region</label>
                    <input 
                      type="text"
                      placeholder="e.g. Mumbai, India"
                      value={formData.address}
                      onChange={e => setFormData({...formData, address: e.target.value})}
                      className="w-full bg-slate-900/50 border border-slate-800 rounded-2xl px-4 py-3.5 focus:ring-2 focus:ring-indigo-600 outline-none transition-all font-bold text-white placeholder:text-slate-700"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Temporary Password</label>
                  <input 
                    type="password" required
                    placeholder="••••••••"
                    value={formData.password}
                    onChange={e => setFormData({...formData, password: e.target.value})}
                    className="w-full bg-slate-900/50 border border-slate-800 rounded-2xl px-4 py-3.5 focus:ring-2 focus:ring-indigo-600 outline-none transition-all font-bold text-white placeholder:text-slate-700"
                  />
                </div>

                <button 
                  type="submit"
                  disabled={submitting}
                  className="w-full py-4 bg-indigo-600 hover:bg-indigo-700 text-white font-black rounded-2xl shadow-xl shadow-indigo-600/20 transition-all active:scale-[0.98] disabled:opacity-50 mt-4 flex items-center justify-center gap-2"
                >
                  {submitting ? (
                    <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                  ) : (
                    'Provision Account'
                  )}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
