'use client';

import React, { useState, useEffect } from 'react';
import { getDatabaseTables, getTableData } from '@/app/actions/admin';
import { Database, Table, Search, ChevronRight, Download, RefreshCw, AlertCircle, Database as DatabaseIcon, ShieldCheck, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';

export default function AdminDatabaseViewer() {
  const [tables, setTables] = useState<string[]>([]);
  const [selectedTable, setSelectedTable] = useState<string | null>(null);
  const [data, setData] = useState<{ columns: string[], rows: any[] } | null>(null);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    loadTables();
  }, []);

  const loadTables = async () => {
    setLoading(true);
    const res = await getDatabaseTables();
    if (res.success && res.data) {
      setTables(res.data);
      if (res.data.length > 0 && !selectedTable) {
        handleSelectTable(res.data[0]);
      }
    } else {
      setError(res.error || 'Failed to load tables');
    }
    setLoading(false);
  };

  const handleSelectTable = async (tableName: string) => {
    setSelectedTable(tableName);
    setLoading(true);
    const res = await getTableData(tableName);
    if (res.success && res.data) {
      setData(res.data);
    } else {
      setError(res.error || 'Failed to load data');
    }
    setLoading(false);
  };

  const filteredRows = data?.rows.filter(row => 
    Object.values(row).some(val => 
      String(val).toLowerCase().includes(query.toLowerCase())
    )
  ) || [];

  return (
    <div className="min-h-screen bg-[#0f172a] text-slate-200 flex">
      {/* Sidebar */}
      <div className="w-72 bg-[#1e293b] border-r border-slate-800 flex flex-col h-screen sticky top-0">
        <div className="p-6 border-b border-slate-800 bg-gradient-to-br from-indigo-500/10 via-transparent to-transparent">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <ShieldCheck className="text-white" size={24} />
            </div>
            <div>
              <h1 className="text-lg font-black text-white tracking-tight">Admin</h1>
              <p className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest leading-none">Database Nexus</p>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-1 custom-scrollbar">
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest px-3 mb-3 mt-2">Data Tables</p>
          {tables.map(table => (
            <button
              key={table}
              onClick={() => handleSelectTable(table)}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all duration-200 group ${
                selectedTable === table 
                ? 'bg-indigo-600 text-white shadow-xl shadow-indigo-600/20' 
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <div className="flex items-center gap-3">
                <Table size={18} className={selectedTable === table ? 'text-indigo-200' : 'text-slate-500 group-hover:text-slate-400'} />
                <span className="font-bold text-sm tracking-tight">{table}</span>
              </div>
              {selectedTable === table && <ChevronRight size={14} className="text-indigo-200" />}
            </button>
          ))}
        </div>

        <div className="p-4 border-t border-slate-800 space-y-2">
          <button 
            onClick={loadTables}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors text-sm font-bold"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            Sync Schema
          </button>
          
          <Link 
            href="/login"
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600/10 hover:bg-indigo-600/20 text-indigo-400 transition-colors text-sm font-bold"
          >
            <ArrowLeft size={14} />
            Back to Portal
          </Link>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* Header */}
        <header className="h-20 border-b border-slate-800 flex items-center justify-between px-8 bg-[#0f172a]/50 backdrop-blur-xl">
          <div className="flex items-center gap-6">
            <h2 className="text-xl font-bold text-white flex items-center gap-3">
              <DatabaseIcon className="text-slate-500" size={20} />
              {selectedTable || 'Select a table'}
              {data && (
                <span className="text-xs font-medium px-2 py-1 bg-slate-800 rounded-lg text-slate-400">
                  {data.rows.length} rows loaded
                </span>
              )}
            </h2>

            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
              <input
                type="text"
                placeholder="Deep search table data..."
                value={query}
                onChange={e => setQuery(e.target.value)}
                className="bg-slate-900 border border-slate-800 rounded-xl pl-10 pr-4 py-2 text-sm focus:ring-2 focus:ring-indigo-600 transition-all outline-none w-80 text-slate-300"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button className="flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white transition-all shadow-lg shadow-indigo-600/10 text-sm font-bold active:scale-95">
              <Download size={14} />
              Export JSON
            </button>
          </div>
        </header>

        {/* Table Content */}
        <div className="flex-1 overflow-auto p-8 custom-scrollbar">
          <AnimatePresence mode="wait">
            {loading ? (
              <motion.div 
                key="loading"
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="h-full flex flex-col items-center justify-center text-slate-500"
              >
                <div className="w-12 h-12 border-4 border-indigo-600/20 border-t-indigo-600 rounded-full animate-spin mb-4" />
                <p className="font-bold tracking-tight">Reconstructing data model...</p>
              </motion.div>
            ) : error ? (
              <motion.div 
                key="error"
                initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
                className="h-full flex flex-col items-center justify-center text-rose-500"
              >
                <div className="w-16 h-16 rounded-2xl bg-rose-500/10 flex items-center justify-center mb-4">
                  <AlertCircle size={32} />
                </div>
                <h3 className="text-xl font-bold mb-2">Access Error</h3>
                <p className="text-sm opacity-80">{error}</p>
                <button onClick={() => handleSelectTable(selectedTable!)} className="mt-6 px-6 py-2 bg-rose-500 text-white rounded-xl font-bold">Retry</button>
              </motion.div>
            ) : data ? (
              <motion.div
                key="table"
                initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                className="rounded-2xl border border-slate-800 overflow-hidden bg-slate-900/50 shadow-2xl shadow-black/20"
              >
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm border-collapse">
                    <thead className="bg-[#1e293b] sticky top-0 z-10">
                      <tr>
                        {data.columns.map(col => (
                          <th key={col} className="px-6 py-4 font-black uppercase text-[10px] tracking-widest text-slate-400 border-b border-slate-800">
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {filteredRows.map((row, i) => (
                        <tr key={i} className="hover:bg-indigo-600/5 transition-colors group">
                          {data.columns.map(col => (
                            <td key={col} className="px-6 py-4 text-slate-300 font-mono text-[13px] border-b border-slate-800/50 whitespace-nowrap">
                              {row[col] === null ? (
                                <span className="text-slate-600 italic">NULL</span>
                              ) : typeof row[col] === 'boolean' ? (
                                <span className={row[col] ? 'text-emerald-500 font-bold' : 'text-rose-500 font-bold'}>
                                  {row[col] ? 'TRUE' : 'FALSE'}
                                </span>
                              ) : row[col]?.length > 50 ? (
                                <span title={row[col]}>{row[col].substring(0, 50)}...</span>
                              ) : (
                                String(row[col])
                              )}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {filteredRows.length === 0 && (
                  <div className="py-20 text-center">
                    <Database size={48} className="mx-auto text-slate-700 mb-4 opacity-50" />
                    <p className="text-slate-500 font-bold">No records found matching your filters.</p>
                  </div>
                )}
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      </div>

      <style jsx global>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
          height: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #334155;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #475569;
        }
      `}</style>
    </div>
  );
}
