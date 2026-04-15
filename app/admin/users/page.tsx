'use client';

import React, { useState, useEffect } from 'react';
import { getCustomers, deleteCustomer } from '@/app/actions/admin';
import { 
  Users, 
  Trash2, 
  Mail, 
  Phone,
  Calendar, 
  MapPin,
  Search, 
  AlertCircle, 
  CheckCircle2,
  ArrowLeft,
  UserCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';

export default function UserManagementPage() {
  const [customers, setCustomers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [status, setStatus] = useState<{ type: 'success' | 'error', msg: string } | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    loadCustomers();
  }, []);

  const loadCustomers = async () => {
    setLoading(true);
    const res = await getCustomers();
    if (res.success) setCustomers(res.data || []);
    setLoading(false);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to remove this customer and their booking history?')) return;
    const res = await deleteCustomer(id);
    if (res.success) {
      setStatus({ type: 'success', msg: 'Customer profile scrubbed' });
      loadCustomers();
    } else {
      setStatus({ type: 'error', msg: res.error || 'Failed to remove customer' });
    }
    setTimeout(() => setStatus(null), 3000);
  };

  const filteredCustomers = customers.filter(c => 
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    c.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.phone.includes(searchQuery)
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
              <UserCircle className="text-violet-500" size={32} />
              User Directory
            </h1>
            <p className="text-slate-400 font-medium mt-1">Global registry of platform customers and authorized drivers</p>
          </div>
        </div>

        {/* Filters & Status */}
        <div className="flex flex-col md:flex-row items-center gap-4 mb-6">
          <div className="relative flex-1 w-full">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
            <input 
              type="text" 
              placeholder="Search by name, email or phone..."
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
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Customer</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Contact</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Address</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Joined</th>
                  <th className="px-6 py-4 text-right"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/50">
                {loading ? (
                  Array(5).fill(0).map((_, i) => (
                    <tr key={i} className="animate-pulse">
                      <td colSpan={5} className="px-6 py-8">
                        <div className="h-4 bg-slate-800 rounded w-full opacity-50" />
                      </td>
                    </tr>
                  ))
                ) : filteredCustomers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-20 text-center">
                      <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-slate-800 mb-4 text-slate-500">
                        <Users size={32} />
                      </div>
                      <p className="text-slate-400 font-bold">No customers found in the registry</p>
                    </td>
                  </tr>
                ) : filteredCustomers.map(user => (
                  <tr key={user.id} className="hover:bg-violet-600/5 transition-colors group">
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-xl bg-violet-600 flex items-center justify-center text-white font-black text-sm shadow-lg shadow-violet-500/20">
                          {user.name.charAt(0).toUpperCase()}
                        </div>
                        <span className="font-bold text-white tracking-tight">{user.name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-slate-400 text-xs font-medium">
                          <Mail size={12} className="text-slate-500" />
                          {user.email}
                        </div>
                        <div className="flex items-center gap-2 text-slate-400 text-xs font-medium">
                          <Phone size={12} className="text-slate-500" />
                          {user.phone}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-2 text-slate-400 text-xs font-medium max-w-[200px] truncate">
                        <MapPin size={12} className="text-slate-500 shrink-0" />
                        {user.address || 'Global Account'}
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-2 text-slate-400 text-xs font-medium">
                        <Calendar size={12} className="text-slate-500" />
                        {mounted ? new Date(user.createdAt).toLocaleDateString() : '...'}
                      </div>
                    </td>
                    <td className="px-6 py-5 text-right">
                      <button 
                        onClick={() => handleDelete(user.id)}
                        className="p-2 text-slate-500 hover:text-rose-500 hover:bg-rose-500/10 rounded-xl transition-all opacity-0 group-hover:opacity-100"
                        title="Remove User Data"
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
    </div>
  );
}
