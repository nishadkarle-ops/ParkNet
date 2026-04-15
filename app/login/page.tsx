'use client';

import React from 'react';
import { ShieldCheck, Car, ArrowLeft, Database, UserCheck, ChevronRight } from 'lucide-react';
import { motion } from 'framer-motion';
import Link from 'next/link';

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 relative overflow-hidden font-sans">
      {/* Animated Background Orbs */}
      <div className="fixed inset-0 pointer-events-none -z-10 overflow-hidden">
        <motion.div
          animate={{ x: [0, 60, 0], y: [0, -40, 0], scale: [1, 1.1, 1] }}
          transition={{ duration: 16, repeat: Infinity, ease: "easeInOut" }}
          className="absolute -top-32 -left-32 w-[600px] h-[600px] bg-gradient-to-br from-blue-100/60 to-cyan-50/40 rounded-full blur-3xl opacity-60"
        />
        <motion.div
          animate={{ x: [0, -50, 0], y: [0, 60, 0], scale: [1, 1.15, 1] }}
          transition={{ duration: 20, repeat: Infinity, ease: "easeInOut" }}
          className="absolute bottom-0 -right-32 w-[500px] h-[500px] bg-gradient-to-br from-violet-100/40 to-purple-50/30 rounded-full blur-3xl opacity-40"
        />
      </div>

      <div className="max-w-5xl w-full">
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <h1 className="text-5xl font-black text-slate-900 tracking-tighter mb-4">
            Welcome to <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600">ParkNet</span>
          </h1>
          <p className="text-lg text-slate-500 font-bold max-w-xl mx-auto">
            Choose your gateway to manage, browse, or monitor parking ecosystems in real-time.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <PortalCard
            href="/customer/login"
            icon={<UserCheck size={32} />}
            title="Customer Portal"
            description="Book your perfect spot, manage reservations, and track history."
            color="emerald"
            delay={0.1}
          />
          <PortalCard
            href="/owner/login"
            icon={<ShieldCheck size={32} />}
            title="Owner Command"
            description="Manage your parking lot, monitor live sessions, and view revenue analytics."
            color="blue"
            delay={0.2}
          />
          <PortalCard
            href="/admin/login"
            icon={<Database size={32} />}
            title="Admin Nexus"
            description="Direct database introspection and core system configuration."
            color="indigo"
            delay={0.3}
          />
        </div>

        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="mt-12 text-center"
        >
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-6 py-3 bg-white border border-slate-200 rounded-2xl text-slate-500 font-bold hover:text-slate-900 hover:border-slate-300 transition-all shadow-sm active:scale-95"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Public Site
          </Link>
        </motion.div>
      </div>
    </div>
  );
}

interface PortalCardProps {
  href: string;
  icon: React.ReactNode;
  title: string;
  description: string;
  color: 'emerald' | 'blue' | 'indigo';
  delay: number;
}

function PortalCard({ href, icon, title, description, color, delay }: PortalCardProps) {
  const colors = {
    emerald: 'from-emerald-500 to-teal-600 group-hover:shadow-emerald-200 hover:border-emerald-400',
    blue: 'from-blue-500 to-indigo-600 group-hover:shadow-blue-200 hover:border-blue-400',
    indigo: 'from-indigo-600 to-violet-700 group-hover:shadow-indigo-200 hover:border-indigo-400',
  };

  const bgColors = {
    emerald: 'bg-emerald-50/50',
    blue: 'bg-blue-50/50',
    indigo: 'bg-indigo-50/50',
  };

  const textColors = {
    emerald: 'text-emerald-600',
    blue: 'text-blue-600',
    indigo: 'text-indigo-600',
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.5 }}
    >
      <Link href={href} className="group block h-full">
        <div className={`h-full bg-white/70 backdrop-blur-xl border border-slate-200 rounded-[2.5rem] p-8 transition-all duration-300 hover:shadow-2xl flex flex-col items-center text-center ${bgColors[color]} hover:border-current border-transparent ring-1 ring-slate-100`}>
          <div className={`w-20 h-20 rounded-3xl bg-gradient-to-br ${colors[color]} flex items-center justify-center text-white mb-6 shadow-xl transition-transform duration-500 group-hover:scale-110 group-hover:rotate-3`}>
            {icon}
          </div>
          <h3 className="text-2xl font-black text-slate-900 mb-3 tracking-tight">{title}</h3>
          <p className="text-slate-500 font-medium text-sm leading-relaxed mb-8">
            {description}
          </p>
          <div className={`mt-auto flex items-center gap-2 font-black uppercase tracking-widest text-[10px] ${textColors[color]}`}>
            Enter Portal <ChevronRight size={14} className="group-hover:translate-x-1 transition-transform" />
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
