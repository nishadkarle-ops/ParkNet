'use client';

import React, { useState, ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, BarChart3, Menu, X, Home, LogOut, Database, Zap, Settings } from 'lucide-react';

interface DashboardLayoutProps {
  children: ReactNode;
}

interface NavItem {
  name: string;
  href: string;
  icon: typeof LayoutDashboard;
}

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const pathname = usePathname();

  const navItems: NavItem[] = [
    { name: 'Operations', href: '/dashboard', icon: LayoutDashboard },
    { name: 'Analytics', href: '/dashboard?tab=analytics', icon: BarChart3 },
    { name: 'Account Settings', href: '/dashboard?tab=account', icon: Settings },
  ];

  const handleNavClick = () => {
    setIsSidebarOpen(false);
  };

  return (
    <div className="flex h-screen bg-gradient-to-br from-slate-50 via-indigo-50/30 to-purple-50/20 overflow-hidden">
      {/* Mobile Sidebar Overlay */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 z-20 bg-slate-900/50 backdrop-blur-sm lg:hidden transition-opacity"
          onClick={() => setIsSidebarOpen(false)}
        ></div>
      )}

      {/* Sidebar - Frosted Glass Effect */}
      <div className={`fixed inset-y-0 left-0 z-30 w-72 bg-white/30 backdrop-blur-2xl border-r border-white/20 shadow-2xl shadow-slate-900/10 transform transition-transform duration-300 ease-out lg:relative lg:translate-x-0 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        {/* Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-br from-slate-900/95 via-slate-900/90 to-indigo-900/95 backdrop-blur-xl" />
        
        {/* Content */}
        <div className="relative h-full flex flex-col">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-white/10">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/50">
                <Zap className="text-white" size={20} />
              </div>
              <div>
                <h1 className="text-lg font-black text-white tracking-tight">ParkNet</h1>
                <p className="text-xs font-bold text-indigo-300 uppercase tracking-wider">Command Center</p>
              </div>
            </div>
            <button 
              onClick={() => setIsSidebarOpen(false)} 
              className="lg:hidden text-slate-300 hover:text-white transition-colors p-1 rounded-lg hover:bg-white/10"
            >
              <X size={20} />
            </button>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-3 mb-3">
              Main Menu
            </div>
            {navItems.map((item) => (
              <Link 
                key={item.name} 
                href={item.href}
                className="group flex items-center gap-3 px-3 py-3 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition-all duration-200 relative overflow-hidden"
                onClick={handleNavClick}
              >
                {/* Hover gradient */}
                <div className="absolute inset-0 bg-gradient-to-r from-indigo-500/0 via-indigo-500/10 to-purple-500/0 opacity-0 group-hover:opacity-100 transition-opacity" />
                
                <div className="relative flex items-center justify-center w-9 h-9 rounded-lg bg-white/5 group-hover:bg-white/10 transition-colors">
                  <item.icon size={18} className="relative z-10" />
                </div>
                <span className="relative z-10 font-bold text-sm">{item.name}</span>
              </Link>
            ))}
          </nav>

          {/* Footer Actions */}
          <div className="p-4 space-y-1.5 border-t border-white/10">
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-3 mb-3">
              System
            </div>
            
            <button 
              onClick={async () => {
                await import('@/app/actions/auth').then(mod => mod.logout());
              }} 
              className="group flex items-center gap-3 w-full px-3 py-3 rounded-xl text-rose-300 hover:text-rose-200 hover:bg-rose-500/10 transition-all duration-200"
            >
              <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-rose-500/10 group-hover:bg-rose-500/20 transition-colors">
                <LogOut size={18} />
              </div>
              <span className="font-bold text-sm">Logout</span>
            </button>

            <Link 
              href="/" 
              className="group flex items-center gap-3 px-3 py-3 rounded-xl text-slate-400 hover:text-slate-300 hover:bg-white/5 transition-all duration-200"
            >
              <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-white/5 group-hover:bg-white/10 transition-colors">
                <Home size={18} />
              </div>
              <span className="font-bold text-sm">Back to Site</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Mobile Header */}
        <header className="lg:hidden flex items-center justify-between p-4 bg-white/40 backdrop-blur-xl border-b border-white/20 shadow-sm">
          <button 
            onClick={() => setIsSidebarOpen(true)} 
            className="p-2 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <Menu size={24} className="text-slate-700" />
          </button>
          <span className="font-black text-slate-900 tracking-tight">Command Center</span>
          <div className="w-10"></div>
        </header>

        {/* Content Area */}
        <main className="flex-1 overflow-x-hidden overflow-y-auto p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
