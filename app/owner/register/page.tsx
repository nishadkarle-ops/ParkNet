'use client';

import React, { useState } from 'react';
import { registerOwner } from '@/app/actions/auth';
import { UserPlus, ArrowLeft, Eye, EyeOff, Lock, User, Mail, AlertCircle, CheckCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function OwnerRegisterPage() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      setLoading(false);
      return;
    }

    const res = await registerOwner({
      username: formData.username,
      email: formData.email,
      password: formData.password
    });

    if (!res.success) {
      setError(res.error || 'Registration failed');
      setLoading(false);
    } else {
      setSuccess(true);
      setTimeout(() => {
        router.push('/dashboard');
      }, 1500);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 relative overflow-hidden py-12">
      {/* Background elements */}
      <div className="fixed inset-0 pointer-events-none -z-10 overflow-hidden">
        <motion.div
          animate={{ x: [0, 40, 0], y: [0, -30, 0], scale: [1, 1.15, 1] }}
          transition={{ duration: 22, repeat: Infinity, ease: "easeInOut" }}
          className="absolute -bottom-32 -left-32 w-[600px] h-[600px] bg-gradient-to-br from-cyan-100/60 to-blue-50/40 rounded-full blur-3xl"
        />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 30, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="max-w-md w-full bg-white/80 backdrop-blur-xl rounded-3xl shadow-2xl shadow-slate-200/50 overflow-hidden border border-white/50"
      >
        <div className="bg-gradient-to-br from-indigo-600 via-blue-600 to-cyan-600 p-8 text-center relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2" />
          <div className="relative z-10 flex flex-col items-center">
            <div className="w-14 h-14 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center mb-4 shadow-lg">
              <UserPlus className="w-7 h-7 text-white" />
            </div>
            <h1 className="text-3xl font-black text-white mb-2 tracking-tight">Onboard as Owner</h1>
            <p className="text-blue-100 font-medium text-sm">Join the ParkNet ecosystem today</p>
          </div>
        </div>
        
        <div className="p-8">
          <AnimatePresence mode="wait">
            {success ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="py-12 text-center space-y-4"
              >
                <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
                  <CheckCircle size={40} />
                </div>
                <h3 className="text-2xl font-black text-slate-800">Welcome Aboard!</h3>
                <p className="text-slate-500 font-medium">Your owner account is ready. Redirecting to your dashboard...</p>
              </motion.div>
            ) : (
              <motion.form 
                key="form"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                onSubmit={handleSubmit} 
                className="space-y-4"
              >
                {error && (
                  <div className="p-3 bg-red-50 text-red-600 border border-red-200 rounded-xl text-sm font-bold text-center flex items-center justify-center gap-2">
                    <AlertCircle size={18} />
                    {error}
                  </div>
                )}
                
                <div className="space-y-1">
                  <label className="text-xs font-black text-slate-500 uppercase tracking-wider ml-1">Username</label>
                  <div className="relative group">
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors">
                      <User size={18} />
                    </div>
                    <input
                      type="text"
                      name="username"
                      required
                      value={formData.username}
                      onChange={handleChange}
                      className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all font-bold text-slate-700"
                      placeholder="business_name"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-black text-slate-500 uppercase tracking-wider ml-1">Business Email</label>
                  <div className="relative group">
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors">
                      <Mail size={18} />
                    </div>
                    <input
                      type="email"
                      name="email"
                      required
                      value={formData.email}
                      onChange={handleChange}
                      className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all font-bold text-slate-700"
                      placeholder="owner@example.com"
                    />
                  </div>
                </div>
                
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1">
                      <label className="text-xs font-black text-slate-500 uppercase tracking-wider ml-1">Password</label>
                      <input
                        type={showPassword ? 'text' : 'password'}
                        name="password"
                        required
                        value={formData.password}
                        onChange={handleChange}
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all font-bold text-slate-700"
                        placeholder="••••••••"
                      />
                    </div>
                    
                    <div className="space-y-1">
                      <label className="text-xs font-black text-slate-500 uppercase tracking-wider ml-1">Confirm</label>
                      <input
                        type={showPassword ? 'text' : 'password'}
                        name="confirmPassword"
                        required
                        value={formData.confirmPassword}
                        onChange={handleChange}
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all font-bold text-slate-700"
                        placeholder="••••••••"
                      />
                    </div>
                </div>

                <div className="flex items-center ml-1">
                    <input 
                      type="checkbox" 
                      id="showPass" 
                      className="rounded border-slate-300 text-blue-600 focus:ring-blue-500" 
                      checked={showPassword} 
                      onChange={() => setShowPassword(!showPassword)}
                    />
                    <label htmlFor="showPass" className="ml-2 text-xs font-bold text-slate-500 cursor-pointer">Show Passwords</label>
                </div>
                
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-black rounded-2xl transition-all shadow-xl shadow-blue-600/20 active:scale-[0.98] disabled:opacity-70 disabled:active:scale-100 mt-4"
                >
                  {loading ? 'Creating Account...' : 'Complete Onboarding'}
                </button>
              </motion.form>
            )}
          </AnimatePresence>

          <div className="mt-8 text-center text-sm font-bold">
            <span className="text-slate-500 italic">Already registered? </span>
            <Link href="/owner/login" className="text-blue-600 hover:text-blue-700 underline decoration-blue-600/30 underline-offset-4">
              Sign In
            </Link>
          </div>
        </div>
        
        <div className="px-8 pb-8 pt-2">
           <Link
            href="/login"
            className="flex items-center justify-center gap-2 text-sm text-slate-400 hover:text-blue-600 transition-colors font-bold"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Portal Selection
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
