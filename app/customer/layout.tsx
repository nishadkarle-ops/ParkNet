'use client';

import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { LayoutDashboard, Search, History, LogOut } from 'lucide-react';
import { logoutCustomer } from '@/app/actions/customer';
import Script from 'next/script';

export default function CustomerLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  // Hide sidebar on login/register pages
  if (pathname === '/customer/login' || pathname === '/customer/register') {
    return <>{children}</>;
  }

  const navItems = [
    { name: 'Dashboard', href: '/customer/dashboard', icon: LayoutDashboard },
    { name: 'Book Parking', href: '/customer/search', icon: Search },
    { name: 'My Bookings', href: '/customer/bookings', icon: History },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row">
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />
      {/* Sidebar Navigation */}
      <aside className="w-full md:w-64 bg-slate-900 border-r border-slate-800 flex flex-col hidden md:flex min-h-screen shrink-0">
        <div className="p-6">
          <Link href="/" className="inline-block">
            <h1 className="text-2xl font-black text-white tracking-tight">ParkNet</h1>
            <p className="text-emerald-400 text-xs font-bold uppercase tracking-wider mt-1">Customer Portal</p>
          </Link>
        </div>

        <nav className="flex-1 px-4 py-8 space-y-2">
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all ${
                  isActive 
                    ? 'bg-emerald-500/10 text-emerald-400' 
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
                }`}
              >
                <item.icon className={`w-5 h-5 ${isActive ? 'text-emerald-400' : 'text-slate-500'}`} />
                {item.name}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800">
          <button
            onClick={() => logoutCustomer()}
            className="flex items-center gap-3 w-full px-4 py-3 rounded-xl text-sm font-semibold text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-all text-left"
          >
            <LogOut className="w-5 h-5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Header */}
      <div className="md:hidden bg-slate-900 border-b border-slate-800 p-4 sticky top-0 z-50 flex items-center justify-between">
         <Link href="/" className="inline-block">
            <h1 className="text-xl font-black text-white tracking-tight">ParkNet</h1>
         </Link>
         
         <div className="flex items-center gap-2">
           {navItems.map((item) => {
             const isActive = pathname === item.href;
             return (
               <Link
                 key={item.href}
                 href={item.href}
                 className={`p-2 rounded-lg ${isActive ? 'bg-emerald-500/20 text-emerald-400' : 'text-slate-400'}`}
               >
                 <item.icon className="w-5 h-5" />
               </Link>
             );
           })}
           <button onClick={() => logoutCustomer()} className="p-2 text-slate-400 hover:text-red-400">
              <LogOut className="w-5 h-5" />
           </button>
         </div>
      </div>

      {/* Main Content Area */}
      <main className="flex-1 overflow-x-hidden">
        {children}
      </main>
    </div>
  );
}
