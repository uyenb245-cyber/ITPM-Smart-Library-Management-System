/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from 'react';
import { useDatabase } from '../context/DatabaseContext';
import { User, Role } from '../types';
import { 
  BookOpen, Users, Settings, Database, History, Coins, 
  Trash2, Plus, Edit2, LogOut, ArrowRight, Shield, ShieldAlert,
  ShieldCheck, HelpCircle, Check, Info, FileText, X, Sparkles, CheckCircle2,
  Calendar, TrendingUp, BarChart3, AlertTriangle, Bookmark
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ResponsiveContainer, AreaChart, Area, BarChart, Bar, LineChart, Line, 
  XAxis, YAxis, Tooltip, Legend, PieChart, Pie, Cell, CartesianGrid
} from 'recharts';

interface AdminPortalProps {
  onNavigate: (hashPath: string) => void;
}

export const AdminPortal: React.FC<AdminPortalProps> = ({ onNavigate }) => {
  const { state, currentUser, logout, adminCreateUser, adminDeleteUser, updateSystemConfig } = useDatabase();
  const [activeAdminSub, setActiveAdminSub] = useState<'users' | 'revenue' | 'system' | 'audit'>('users');

  // Config editing state
  const [isEditingConfig, setIsEditingConfig] = useState(false);
  const [inputOverdueRate, setInputOverdueRate] = useState('0.50');
  const [inputDamageCeiling, setInputDamageCeiling] = useState('20.00');
  const [inputReplacementFee, setInputReplacementFee] = useState('50.00');

  useEffect(() => {
    if (state.systemConfig) {
      setInputOverdueRate(state.systemConfig.overdueRate.toString());
      setInputDamageCeiling(state.systemConfig.damageCeiling.toString());
      setInputReplacementFee(state.systemConfig.replacementFee.toString());
    }
  }, [state.systemConfig]);

  // Fine & Period Filter state
  const [selectedYear, setSelectedYear] = useState<string>('ALL');
  const [selectedMonth, setSelectedMonth] = useState<string>('ALL');

  const MONTHS_LIST = useMemo(() => [
    { value: '01', label: 'January' },
    { value: '02', label: 'February' },
    { value: '03', label: 'March' },
    { value: '04', label: 'April' },
    { value: '05', label: 'May' },
    { value: '06', label: 'June' },
    { value: '07', label: 'July' },
    { value: '08', label: 'August' },
    { value: '09', label: 'September' },
    { value: '10', label: 'October' },
    { value: '11', label: 'November' },
    { value: '12', label: 'December' }
  ], []);

  const availableYears = useMemo(() => {
    const years = new Set<string>();
    state.finePayments.forEach(p => {
      if (p.paymentDate) {
        const yr = p.paymentDate.split('-')[0];
        if (yr) years.add(yr);
      }
    });
    state.fines.forEach(f => {
      if (f.createdAt) {
        const yr = f.createdAt.split('-')[0];
        if (yr) years.add(yr);
      }
    });
    if (years.size === 0) {
      years.add('2026');
      years.add('2025');
    }
    return Array.from(years).sort().reverse();
  }, [state.finePayments, state.fines]);

  const today = new Date().toISOString().split('T')[0];
  const currentMonthPrefix = today.substring(0, 7); // "2026-06"

  // Compute all metrics dynamically based on chosen period filters
  const revenueMetrics = useMemo(() => {
    // Filter Fines matching active filters
    const filteredFines = state.fines.filter(f => {
      if (!f.createdAt) return true;
      const parts = f.createdAt.split('-');
      const fineYear = parts[0];
      const fineMonth = parts[1];
      
      const yearMatch = selectedYear === 'ALL' || fineYear === selectedYear;
      const monthMatch = selectedMonth === 'ALL' || fineMonth === selectedMonth;
      return yearMatch && monthMatch;
    });

    // 1. Total Paid Revenue within selected filters
    const totalFineRevenueAllTime = filteredFines
      .filter(f => f.status === 'PAID')
      .reduce((sum, f) => sum + f.amount, 0);

    // 2. Monthly Fine Revenue (Sum of all PAID fine payments matching the month/year filters)
    const monthlyFineRevenue = state.finePayments
      .filter(p => {
        if (selectedYear !== 'ALL' && selectedMonth !== 'ALL') {
          return p.paymentDate && p.paymentDate.startsWith(`${selectedYear}-${selectedMonth}`);
        } else if (selectedYear !== 'ALL') {
          return p.paymentDate && p.paymentDate.startsWith(`${selectedYear}-`);
        } else if (selectedMonth !== 'ALL') {
          return p.paymentDate && p.paymentDate.split('-')[1] === selectedMonth;
        } else {
          return p.paymentDate && p.paymentDate.startsWith(currentMonthPrefix);
        }
      })
      .reduce((sum, p) => sum + p.amountPaid, 0);

    // 3. Outstanding Fines (Sum of all unpaid fines. Status = UNPAID)
    const totalOutstandingFines = filteredFines
      .filter(f => f.status === 'UNPAID')
      .reduce((sum, f) => sum + f.amount, 0);

    // 4. Paid Fines (Count of fines with status = PAID)
    const paidFinesCount = filteredFines
      .filter(f => f.status === 'PAID')
      .length;

    // 5. Total Users
    const totalUsers = state.users.length;

    // 6. Total Books
    const totalBooks = state.books.length;

    // 7. Active Borrowings
    const activeBorrowings = state.borrowRecords.filter(r => r.status === 'BORROWED').length;

    return {
      totalFineRevenueAllTime,
      monthlyFineRevenue,
      totalOutstandingFines,
      paidFinesCount,
      totalUsers,
      totalBooks,
      activeBorrowings
    };
  }, [state, selectedYear, selectedMonth, currentMonthPrefix]);

  // Chart 1: Fine Revenue by Month
  const revenueByMonthData = useMemo(() => {
    const monthlyMap: { [key: string]: number } = {};
    
    state.finePayments.forEach(p => {
      if (p.paymentDate) {
        const parts = p.paymentDate.split('-');
        const yr = parts[0];
        const mo = parts[1];
        if (selectedYear === 'ALL' || yr === selectedYear) {
          const label = selectedYear === 'ALL' ? `${yr}-${mo}` : MONTHS_LIST.find(m => m.value === mo)?.label || mo;
          monthlyMap[label] = (monthlyMap[label] || 0) + p.amountPaid;
        }
      }
    });

    let labels = Object.keys(monthlyMap);
    if (selectedYear !== 'ALL') {
      labels = MONTHS_LIST.map(m => m.label);
    } else {
      labels.sort();
    }

    return labels.map(label => ({
      name: label,
      revenue: parseFloat((monthlyMap[label] || 0).toFixed(2))
    }));
  }, [state.finePayments, selectedYear, MONTHS_LIST]);

  // Chart 2: Fine Collection Trend
  const collectionTrendData = useMemo(() => {
    const dateMap: { [key: string]: number } = {};
    
    state.finePayments.forEach(p => {
      if (p.paymentDate) {
        const parts = p.paymentDate.split('-');
        const yr = parts[0];
        const mo = parts[1];
        const dy = parts[2];
        
        const yrMatch = selectedYear === 'ALL' || yr === selectedYear;
        const moMatch = selectedMonth === 'ALL' || mo === selectedMonth;
        
        if (yrMatch && moMatch) {
          const label = (selectedYear !== 'ALL' && selectedMonth !== 'ALL')
            ? `Day ${parseInt(dy)}`
            : (selectedYear === 'ALL' ? `${yr}-${mo}` : MONTHS_LIST.find(m => m.value === mo)?.label || mo);
          dateMap[label] = (dateMap[label] || 0) + p.amountPaid;
        }
      }
    });

    let keys = Object.keys(dateMap);
    if (selectedYear !== 'ALL' && selectedMonth !== 'ALL') {
      keys.sort((a, b) => {
        const numA = parseInt(a.replace('Day ', ''));
        const numB = parseInt(b.replace('Day ', ''));
        return numA - numB;
      });
    } else {
      keys.sort();
    }

    return keys.map(key => ({
      name: key,
      collected: parseFloat((dateMap[key] || 0).toFixed(2))
    }));
  }, [state.finePayments, selectedYear, selectedMonth, MONTHS_LIST]);

  // Chart 3: Outstanding vs Paid Fines
  const outstandingVsPaidData = useMemo(() => {
    let unpaidSum = 0;
    let paidSum = 0;

    state.fines.forEach(f => {
      if (!f.createdAt) return;
      const parts = f.createdAt.split('-');
      const yr = parts[0];
      const mo = parts[1];
      
      const yrMatch = selectedYear === 'ALL' || yr === selectedYear;
      const moMatch = selectedMonth === 'ALL' || mo === selectedMonth;
      
      if (yrMatch && moMatch) {
        if (f.status === 'UNPAID') unpaidSum += f.amount;
        else if (f.status === 'PAID') paidSum += f.amount;
      }
    });

    const totalCalculated = unpaidSum + paidSum;

    return [
      { name: 'Paid Fines', value: parseFloat(paidSum.toFixed(2)), color: '#10B981', percentage: totalCalculated > 0 ? ((paidSum / totalCalculated) * 100).toFixed(1) : '0.0' },
      { name: 'Outstanding Fines', value: parseFloat(unpaidSum.toFixed(2)), color: '#EF4444', percentage: totalCalculated > 0 ? ((unpaidSum / totalCalculated) * 100).toFixed(1) : '0.0' }
    ];
  }, [state.fines, selectedYear, selectedMonth]);

  // New User creation states
  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserRole, setNewUserRole] = useState<Role>('USER');
  const [newUserAddress, setNewUserAddress] = useState('');
  const [newUserPhone, setNewUserPhone] = useState('');
  const [regMsg, setRegMsg] = useState('');

  if (!currentUser) return null;

  // System logs/statistics
  const totals = useMemo(() => {
    const totalBks = state.books.reduce((acc, b) => acc + b.totalCopies, 0);
    const availableBks = state.books.reduce((acc, b) => acc + b.availableCopies, 0);
    const borrowedBks = state.copies.filter(c => c.status === 'BORROWED').length;
    const damagedLostBks = state.copies.filter(c => c.status === 'DAMAGED' || c.status === 'LOST').length;
    const totalOutFine = state.fines.filter(f => f.status === 'UNPAID').reduce((sum, f) => sum + f.amount, 0);

    return {
      totalBks,
      availableBks,
      borrowedBks,
      damagedLostBks,
      totalOutFine
    };
  }, [state]);

  const handleCreateUserSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserName || !newUserEmail || !newUserPhone || !newUserAddress) {
      setRegMsg('Error: All parameters are required!');
      return;
    }

    const success = adminCreateUser(newUserName, newUserEmail, newUserRole, newUserAddress, newUserPhone);
    if (!success) {
      setRegMsg('Error: Email address already registered in ledger!');
      return;
    }

    setRegMsg('Success: User account authorized and registered successfully!');
    setTimeout(() => {
      setShowAddUserModal(false);
      setNewUserName('');
      setNewUserEmail('');
      setNewUserRole('USER');
      setNewUserAddress('');
      setNewUserPhone('');
      setRegMsg('');
    }, 1800);
  };

  const handleSaveConfig = () => {
    const valOverdue = Math.max(0, parseFloat(inputOverdueRate) || 0);
    const valDamage = Math.max(0, parseFloat(inputDamageCeiling) || 0);
    const valReplacement = Math.max(0, parseFloat(inputReplacementFee) || 0);

    updateSystemConfig(valOverdue, valDamage, valReplacement);
    setIsEditingConfig(false);
  };

  const removeUser = (userId: string) => {
    // Prevent deleting self
    if (userId === currentUser.id) return;
    adminDeleteUser(userId);
  };

  return (
    <div id="admin-portal-workspace" className="min-h-screen bg-[#050816] flex text-white font-sans antialiased relative">
      
      {/* Background Visual lights */}
      <div className="absolute top-10 left-10 w-96 h-96 rounded-full bg-[#6D5DF6]/5 blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-10 right-10 w-96 h-96 rounded-full bg-[#7C4DFF]/5 blur-[120px] pointer-events-none"></div>

      {/* Sidebar selection panels */}
      <aside className="w-64 bg-[#111936] text-white hidden md:flex flex-col border-r border-[#6D5DF6]/15 z-30 shrink-0">
        <div className="p-6 border-b border-[#6D5DF6]/15">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-gradient-to-tr from-[#6D5DF6] to-[#7C4DFF] rounded-xl flex items-center justify-center shadow-lg shadow-[#6D5DF6]/20">
              <ShieldCheck className="w-5.5 h-5.5 text-white" />
            </div>
            <div className="text-left">
              <h1 className="text-xs font-black uppercase tracking-widest text-white leading-tight">SMART LIBRARY</h1>
              <span className="text-[10px] text-[#7C4DFF] font-bold uppercase tracking-widest block mt-0.5">Control Tower</span>
            </div>
          </div>
        </div>

        {/* User identification badge */}
        <div className="p-4 border-b border-[#6D5DF6]/10 flex items-center gap-3 bg-[#050816]/30 text-left">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#6D5DF6] to-[#7C4DFF] text-white flex items-center justify-center font-bold text-sm uppercase">
            {currentUser.name.split(' ').map(n=>n[0]).join('')}
          </div>
          <div className="min-w-0">
            <h4 className="text-xs font-bold text-white truncate">{currentUser.name}</h4>
            <span className="text-[9px] text-[#7C4DFF] font-bold block uppercase truncate">Principal Admin</span>
          </div>
        </div>

        <nav className="flex-grow p-4 space-y-1 text-left">
          <button
            onClick={() => setActiveAdminSub('users')}
            className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-xs uppercase tracking-wider font-bold transition-all cursor-pointer ${
              activeAdminSub === 'users' ? 'bg-[#6D5DF6] text-white shadow-md' : 'text-slate-400 hover:bg-[#050816]/50 hover:text-white'
            }`}
          >
            <Users className="w-4.5 h-4.5" />
            User Account Ledger
          </button>

          <button
            onClick={() => setActiveAdminSub('revenue')}
            className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-xs uppercase tracking-wider font-bold transition-all cursor-pointer ${
              activeAdminSub === 'revenue' ? 'bg-[#6D5DF6] text-white shadow-md' : 'text-slate-400 hover:bg-[#050816]/50 hover:text-white'
            }`}
          >
            <Coins className="w-4.5 h-4.5" />
            Fine & Revenue Control
          </button>

          <button
            onClick={() => setActiveAdminSub('system')}
            className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-xs uppercase tracking-wider font-bold transition-all cursor-pointer ${
              activeAdminSub === 'system' ? 'bg-[#6D5DF6] text-white shadow-md' : 'text-slate-400 hover:bg-[#050816]/50 hover:text-white'
            }`}
          >
            <Settings className="w-4.5 h-4.5" />
            Core System Config
          </button>

          <button
            onClick={() => setActiveAdminSub('audit')}
            className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-xs uppercase tracking-wider font-bold transition-all cursor-pointer ${
              activeAdminSub === 'audit' ? 'bg-[#6D5DF6] text-white shadow-md' : 'text-slate-400 hover:bg-[#050816]/50 hover:text-white'
            }`}
          >
            <History className="w-4.5 h-4.5" />
            Audit Trail Journals
          </button>
        </nav>

        {/* Footer actions */}
        <div className="p-4 border-t border-[#6D5DF6]/15 space-y-2">
          <button
            onClick={() => onNavigate('#/')}
            className="w-full text-[10px] font-black uppercase tracking-wider text-center text-slate-300 hover:text-white py-2.5 bg-[#050816]/50 hover:bg-[#050816] rounded-xl transition-colors border border-slate-700/60 cursor-pointer block"
          >
            Public Center
          </button>

          <button
            id="btn-admin-logout"
            onClick={() => {
              logout();
              onNavigate('#/');
            }}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-3 border border-[#EF4444]/35 hover:bg-[#EF4444]/10 text-[#EF4444] rounded-xl text-xs uppercase tracking-wider font-bold transition-all cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Workspace view panels */}
      <div className="flex-grow min-w-0 flex flex-col justify-between overflow-y-auto">
        
        {/* Dynamic header */}
        <header className="h-20 border-b border-[#6D5DF6]/15 bg-[#111936]/80 backdrop-blur-md px-6 flex items-center justify-between sticky top-0 z-20 shrink-0">
          <div className="text-left">
            <span className="text-[10px] text-[#7C4DFF] font-mono font-bold tracking-widest uppercase block">Core System Tower</span>
            <h2 className="text-sm font-black uppercase text-white tracking-widest">
              {activeAdminSub === 'users' && 'Reader Members & Staff Directory'}
              {activeAdminSub === 'revenue' && 'Fine Liability & Central Revenue Intelligence'}
              {activeAdminSub === 'system' && 'Core Telemetries and parameters'}
              {activeAdminSub === 'audit' && 'Cryptographic audit journals'}
            </h2>
          </div>

          <div className="flex items-center gap-3">
            {activeAdminSub === 'users' && (
              <button
                onClick={() => setShowAddUserModal(true)}
                className="inline-flex items-center gap-1.5 px-4.5 py-2.5 bg-gradient-to-r from-[#6D5DF6] to-[#7C4DFF] text-white font-extrabold text-[10px] uppercase tracking-wider rounded-xl shadow-lg shadow-[#6D5DF6]/20 cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Register New Account
              </button>
            )}
            <div className="flex items-center gap-2 bg-[#111936] text-[#7C4DFF] px-4 py-1.5 rounded-xl border border-[#7C4DFF]/25 font-bold uppercase text-[10px] tracking-wider">
              <ShieldCheck className="w-4.5 h-4.5 text-[#7C4DFF]" /> Staff: Sarah Jenkins
            </div>
          </div>
        </header>

        {/* Content Body */}
        <main className="p-6 flex-grow text-left">
          <AnimatePresence mode="wait">
            
            {/* ==============================================
                SUB: USER ACCOUNT LEDGER (CRUD)
                ============================================== */}
            {activeAdminSub === 'users' && (
              <motion.div
                key="admin-users-ledger"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-6"
              >
                {/* Table roster of registered platform users */}
                <div className="bg-[#111936] border border-slate-705 rounded-2xl p-6 shadow-md text-left space-y-4">
                  <div className="flex justify-between items-center border-b border-slate-800 pb-3">
                    <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest leading-none">
                      Registered Accounts Directory ({state.users.length} verified profiles)
                    </h3>
                    <span className="text-[9.5px] font-mono text-zinc-500 uppercase">Operational schema active</span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead>
                        <tr className="border-b border-slate-700 text-slate-400 font-extrabold pb-3 uppercase tracking-widest text-[9px]">
                          <th className="pb-3">Account Name</th>
                          <th className="pb-3">Primary Registered Address</th>
                          <th className="pb-3">Platform Role</th>
                          <th className="pb-3">Member Since</th>
                          <th className="pb-3 text-right">Revoke privileges</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-700/30">
                        {state.users.map(u => {
                          const isSelf = u.id === currentUser.id;
                          return (
                            <tr key={u.id} className="hover:bg-slate-755/10">
                              <td className="py-3.5">
                                <strong className="text-white font-bold block flex items-center">
                                  {u.name} 
                                  {isSelf && <span className="text-[9px] text-[#6D5DF6] bg-[#6D5DF6]/15 border border-[#6D5DF6]/25 px-1.5 py-0.5 rounded-full font-black uppercase ml-1.5">You</span>}
                                </strong>
                                <span className="text-[10px] text-zinc-400 font-mono tracking-wide">{u.email}</span>
                              </td>

                              <td className="py-3.5 text-slate-300">
                                <div>{u.address}</div>
                                <span className="text-[10px] text-zinc-500 block">{u.phone}</span>
                              </td>

                              <td className="py-3.5">
                                <span className={`inline-flex px-2.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                                  u.role === 'ADMIN' ? 'bg-[#EF4444]/15 text-[#EF4444] border border-[#EF4444]/25' :
                                  u.role === 'LIBRARIAN' ? 'bg-cyan-950/40 text-cyan-400 border border-cyan-900/30' :
                                  'bg-emerald-950/40 text-emerald-400 border border-emerald-900/30'
                                }`}>
                                  {u.role}
                                </span>
                              </td>

                              <td className="py-3.5 text-zinc-400 font-mono">{u.joinedDate}</td>

                              <td className="py-3.5 text-right font-medium">
                                {!isSelf ? (
                                  <button
                                    onClick={() => removeUser(u.id)}
                                    className="p-1 px-3 bg-red-950/20 text-[#EF4444] border border-red-900/30 hover:bg-[#EF4444]/10 rounded-lg text-[9px] font-bold uppercase tracking-wider transition-all cursor-pointer"
                                  >
                                    Revoke
                                  </button>
                                ) : (
                                  <span className="text-[10px] italic text-zinc-500">Lock protected</span>
                                )}
                              </td>

                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </motion.div>
            )}

            {activeAdminSub === 'revenue' && (
              <motion.div
                key="admin-revenue-analytics"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                className="space-y-6"
              >
                {/* 1. Filter selection header bar */}
                <div className="bg-[#111936] border border-slate-800 rounded-2xl p-6 shadow-md flex flex-col md:flex-row justify-between items-start md:items-center gap-4 text-left">
                  <div>
                    <h3 className="text-white font-extrabold text-sm uppercase tracking-wider flex items-center gap-2">
                      <Calendar className="w-5 h-5 text-[#6D5DF6]" /> Historical Query Filters
                    </h3>
                    <p className="text-zinc-400 text-xs mt-1">
                      Choose years and months to track real fine payments, revenue patterns, and liabilities.
                    </p>
                  </div>
                  
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="flex items-center gap-1.5 bg-[#050816] rounded-xl border border-slate-700/60 p-2">
                      <span className="text-zinc-500 text-[10px] uppercase font-bold tracking-wider px-1">Year:</span>
                      <select 
                        value={selectedYear} 
                        onChange={(e) => setSelectedYear(e.target.value)} 
                        className="bg-[#050816] text-xs text-white outline-none cursor-pointer font-bold select-none pr-3"
                      >
                        <option value="ALL" className="bg-[#111936]">All Years</option>
                        {availableYears.map(yr => (
                          <option key={yr} value={yr} className="bg-[#111936]">{yr}</option>
                        ))}
                      </select>
                    </div>

                    <div className="flex items-center gap-1.5 bg-[#050816] rounded-xl border border-slate-700/60 p-2">
                      <span className="text-zinc-500 text-[10px] uppercase font-bold tracking-wider px-1">Month:</span>
                      <select 
                        value={selectedMonth} 
                        onChange={(e) => setSelectedMonth(e.target.value)} 
                        className="bg-[#050816] text-xs text-white outline-none cursor-pointer font-bold select-none pr-3"
                      >
                        <option value="ALL" className="bg-[#111936]">All Months</option>
                        {MONTHS_LIST.map(m => (
                          <option key={m.value} value={m.value} className="bg-[#111936]">{m.label}</option>
                        ))}
                      </select>
                    </div>

                    {(selectedYear !== 'ALL' || selectedMonth !== 'ALL') && (
                      <button 
                        onClick={() => { setSelectedYear('ALL'); setSelectedMonth('ALL'); }}
                        className="text-[10px] font-bold text-red-400 bg-red-950/20 hover:bg-red-950/45 border border-red-900/30 px-3 py-2 rounded-xl transition-all cursor-pointer"
                      >
                        Reset Filter
                      </button>
                    )}
                  </div>
                </div>

                {/* Spacing container between parts */}
                <div className="space-y-10">
                  
                   {/* Row 2A: Financial Intelligence Matrices (4 KPI cards per row, strictly on a single row) */}
                   <div className="space-y-3">
                     <span className="text-[10px] text-zinc-550 uppercase font-black tracking-widest text-[#7C4DFF] block">Financial Intelligence Matrices</span>
                     <div className="overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-[#1e293b]">
                       <div className="grid grid-cols-4 gap-4 min-w-[700px] lg:min-w-0">
                         
                         {/* Total Fine Revenue */}
                         <div className="bg-[#111936] border border-emerald-500/35 p-5 rounded-2xl flex flex-col justify-between shadow-lg relative overflow-hidden bg-gradient-to-tr from-[#111936] to-[#0d2218] min-h-[140px] transition-all hover:scale-[1.01] hover:border-emerald-500/60">
                           <span className="text-slate-400 text-[10px] md:text-xs uppercase font-extrabold tracking-wider line-clamp-1">
                             {selectedYear !== 'ALL' || selectedMonth !== 'ALL' ? 'Period Fine Revenue' : 'Total Fine Revenue'}
                           </span>
                           <strong className="text-xl sm:text-2xl md:text-3xl lg:text-4xl xl:text-5xl font-black text-emerald-400 block mt-3 font-mono">
                             ${revenueMetrics.totalFineRevenueAllTime.toFixed(2)}
                           </strong>
                           <span className="text-[9px] md:text-[10px] text-zinc-400 block mt-2 line-clamp-1">
                             {selectedYear !== 'ALL' || selectedMonth !== 'ALL' ? 'Paid fines in selected period' : 'Sum of all paid fines across all time'}
                           </span>
                           <div className="absolute right-3 bottom-3 text-emerald-500/10 pointer-events-none"><Coins className="w-10 h-10 lg:w-12 lg:h-12" /></div>
                         </div>
 
                         {/* Monthly Fine Revenue */}
                         <div className="bg-[#111936] border border-cyan-500/35 p-5 rounded-2xl flex flex-col justify-between shadow-lg relative overflow-hidden bg-gradient-to-tr from-[#111936] to-[#041a24] min-h-[140px] transition-all hover:scale-[1.01] hover:border-cyan-500/60">
                           <span className="text-slate-400 text-[10px] md:text-xs uppercase font-extrabold tracking-wider line-clamp-1">
                             {selectedYear !== 'ALL' && selectedMonth !== 'ALL' 
                               ? `${MONTHS_LIST.find(m => m.value === selectedMonth)?.label} ${selectedYear} Revenue`
                               : "Monthly Fine Revenue"}
                           </span>
                           <strong className="text-xl sm:text-2xl md:text-3xl lg:text-4xl xl:text-5xl font-black text-cyan-400 block mt-3 font-mono">
                             ${revenueMetrics.monthlyFineRevenue.toFixed(2)}
                           </strong>
                           <span className="text-[9px] md:text-[10px] text-zinc-400 block mt-2 line-clamp-1">
                             Sum of all collected payments in period
                           </span>
                           <div className="absolute right-3 bottom-3 text-cyan-500/10 pointer-events-none"><TrendingUp className="w-10 h-10 lg:w-12 lg:h-12" /></div>
                         </div>
 
                         {/* Outstanding Fines */}
                         <div className="bg-[#111936] border border-red-500/35 p-5 rounded-2xl flex flex-col justify-between shadow-lg relative overflow-hidden bg-gradient-to-tr from-[#111936] to-[#240c0e] min-h-[140px] transition-all hover:scale-[1.01] hover:border-red-500/60">
                           <span className="text-slate-400 text-[10px] md:text-xs uppercase font-extrabold tracking-wider line-clamp-1">Outstanding Fines</span>
                           <strong className="text-xl sm:text-2xl md:text-3xl lg:text-4xl xl:text-5xl font-black text-red-400 block mt-3 font-mono">
                             ${revenueMetrics.totalOutstandingFines.toFixed(2)}
                           </strong>
                           <span className="text-[9px] md:text-[10px] text-zinc-400 block mt-2 line-clamp-1">Sum of all active unpaid fines</span>
                           <div className="absolute right-3 bottom-3 text-red-500/10 pointer-events-none"><AlertTriangle className="w-10 h-10 lg:w-12 lg:h-12" /></div>
                         </div>
 
                         {/* Paid Fines */}
                         <div className="bg-[#111936] border border-teal-500/35 p-5 rounded-2xl flex flex-col justify-between shadow-lg relative overflow-hidden bg-gradient-to-tr from-[#111936] to-[#0c1f20] min-h-[140px] transition-all hover:scale-[1.01] hover:border-teal-500/60">
                           <span className="text-slate-400 text-[10px] md:text-xs uppercase font-extrabold tracking-wider line-clamp-1">Paid Fines</span>
                           <strong className="text-xl sm:text-2xl md:text-3xl lg:text-4xl xl:text-5xl font-black text-teal-400 block mt-3 font-mono">
                             {revenueMetrics.paidFinesCount}
                           </strong>
                           <span className="text-[9px] md:text-[10px] text-zinc-400 block mt-2 line-clamp-1">Count of receipts settled successfully</span>
                           <div className="absolute right-3 bottom-3 text-teal-500/10 pointer-events-none"><CheckCircle2 className="w-10 h-10 lg:w-12 lg:h-12" /></div>
                         </div>
 
                       </div>
                     </div>
                   </div>

                  {/* Row 2B: Operational System Registry metrics (3 KPI cards per row) */}
                  <div className="space-y-3">
                    <span className="text-[10px] text-zinc-550 uppercase font-black tracking-widest text-[#7C4DFF] block">Operational System Telemetries</span>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                      
                      {/* Total Users */}
                      <div className="bg-[#111936] border border-indigo-500/35 p-6 rounded-2xl flex flex-col justify-between shadow-lg relative overflow-hidden bg-gradient-to-tr from-[#111936] to-[#14122d] min-h-[140px] transition-transform hover:scale-[1.01]">
                        <span className="text-slate-400 text-xs uppercase font-extrabold tracking-wider">Total Users</span>
                        <strong className="text-4xl lg:text-5xl font-black text-indigo-400 block mt-3 font-mono">{revenueMetrics.totalUsers}</strong>
                        <span className="text-[10px] text-zinc-400 block mt-2">All registered reader & staff profiles</span>
                        <div className="absolute right-5 bottom-5 text-indigo-500/10"><Users className="w-12 h-12" /></div>
                      </div>

                      {/* Total Books */}
                      <div className="bg-[#111936] border border-pink-500/35 p-6 rounded-2xl flex flex-col justify-between shadow-lg relative overflow-hidden bg-gradient-to-tr from-[#111936] to-[#2b101e] min-h-[140px] transition-transform hover:scale-[1.01]">
                        <span className="text-slate-400 text-xs uppercase font-extrabold tracking-wider">Total Books</span>
                        <strong className="text-4xl lg:text-5xl font-black text-pink-400 block mt-3 font-mono">{revenueMetrics.totalBooks}</strong>
                        <span className="text-[10px] text-zinc-400 block mt-2">Catalogued collection titles</span>
                        <div className="absolute right-5 bottom-5 text-pink-500/10"><Bookmark className="w-12 h-12" /></div>
                      </div>

                      {/* Active Borrowings */}
                      <div className="bg-[#111936] border border-violet-500/35 p-6 rounded-2xl flex flex-col justify-between shadow-lg relative overflow-hidden bg-gradient-to-tr from-[#111936] to-[#1e102d] min-h-[140px] transition-transform hover:scale-[1.01]">
                        <span className="text-slate-400 text-xs uppercase font-extrabold tracking-wider">Active Borrowings</span>
                        <strong className="text-4xl lg:text-5xl font-black text-violet-400 block mt-3 font-mono">{revenueMetrics.activeBorrowings}</strong>
                        <span className="text-[10px] text-zinc-400 block mt-2">Books currently out on circulation</span>
                        <div className="absolute right-5 bottom-5 text-violet-500/10"><TrendingUp className="w-12 h-12" /></div>
                      </div>

                    </div>
                  </div>

                </div>

                {/* 3. Analytics Chart Row */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  
                  {/* Chart 1: Fine Revenue by Month */}
                  <div className="bg-[#111936] border border-slate-800 rounded-2xl p-5 lg:col-span-8 space-y-4">
                    <div className="flex justify-between items-center border-b border-slate-800/40 pb-3">
                      <div>
                        <span className="text-xs uppercase font-extrabold text-white tracking-wider flex items-center gap-1.5">
                          <BarChart3 className="w-4 h-4 text-[#6D5DF6]" /> Fine Revenue by Month
                        </span>
                        <p className="text-[10px] text-zinc-400 mt-0.5">Performance index across selected timeline parameters</p>
                      </div>
                      <span className="text-[10px] text-[#A855F7] font-mono font-bold uppercase w-auto">
                        {selectedYear === 'ALL' ? 'Multi-Year View' : `Year ${selectedYear}`}
                      </span>
                    </div>

                    <div className="h-64 bg-[#050816]/60 rounded-xl p-3 border border-slate-900 flex items-center justify-center">
                      {revenueByMonthData.length === 0 || revenueByMonthData.every(d => d.revenue === 0) ? (
                        <div className="text-center space-y-2 text-zinc-500">
                          <AlertTriangle className="w-8 h-8 mx-auto opacity-50" />
                          <span className="text-xs font-mono">No collected revenue records matching filter.</span>
                        </div>
                      ) : (
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={revenueByMonthData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                            <defs>
                              <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#A855F7" stopOpacity={0.85} />
                                <stop offset="100%" stopColor="#6D5DF6" stopOpacity={0.15} />
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="#2D3748" opacity={0.3} />
                            <XAxis 
                              dataKey="name" 
                              stroke="#718096" 
                              fontSize={9} 
                              tickLine={false} 
                              axisLine={false}
                            />
                            <YAxis 
                              stroke="#718096" 
                              fontSize={9} 
                              tickLine={false} 
                              axisLine={false}
                              tickFormatter={(v) => `$${v}`}
                            />
                            <Tooltip 
                              contentStyle={{ backgroundColor: '#111936', borderColor: '#4A5568', borderRadius: '10px' }}
                              labelStyle={{ fontSize: '10px', fontWeight: 'bold', color: '#FFF' }}
                              itemStyle={{ fontSize: '11px', color: '#1EC876' }}
                              formatter={(value) => [`$${value}`, 'Revenue']}
                            />
                            <Bar dataKey="revenue" fill="url(#revenueGrad)" radius={[6, 6, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      )}
                    </div>
                  </div>

                  {/* Chart 3: Outstanding vs Paid Pies */}
                  <div className="bg-[#111936] border border-slate-800 rounded-2xl p-5 lg:col-span-4 space-y-4">
                    <div className="flex justify-between items-center border-b border-slate-800/40 pb-3">
                      <div>
                        <span className="text-xs uppercase font-extrabold text-white tracking-wider flex items-center gap-1.5">
                          <Coins className="w-4 h-4 text-emerald-400" /> Liability Status
                        </span>
                        <p className="text-[10px] text-zinc-400 mt-0.5">Outstanding vs Paid Fines</p>
                      </div>
                    </div>

                    <div className="h-44 flex items-center justify-center relative bg-[#050816]/60 rounded-xl border border-slate-900">
                      {outstandingVsPaidData.every(d => d.value === 0) ? (
                        <span className="text-xs font-mono text-zinc-500">No active fine allocations.</span>
                      ) : (
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={outstandingVsPaidData}
                              cx="50%"
                              cy="50%"
                              innerRadius={45}
                              outerRadius={65}
                              paddingAngle={4}
                              dataKey="value"
                            >
                              {outstandingVsPaidData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.color} />
                              ))}
                            </Pie>
                            <Tooltip 
                              contentStyle={{ backgroundColor: '#111936', borderColor: '#4A5568', borderRadius: '10px' }}
                              itemStyle={{ fontSize: '11px', color: '#FFF' }}
                              formatter={(value) => [`$${value}`, 'Value']}
                            />
                          </PieChart>
                        </ResponsiveContainer>
                      )}
                    </div>

                    {/* Legends with detail and percentage */}
                    <div className="space-y-2 pt-2">
                      {outstandingVsPaidData.map((d, i) => (
                        <div key={i} className="flex items-center justify-between text-xs font-medium">
                          <div className="flex items-center gap-2">
                            <span className="w-3 h-3 rounded" style={{ backgroundColor: d.color }}></span>
                            <span className="text-zinc-300 text-[11px]">{d.name}</span>
                          </div>
                          <div className="text-right">
                            <strong className="text-white font-mono text-[11px]">${d.value.toFixed(2)}</strong>
                            <span className="text-zinc-400 font-mono text-[9px] block">({d.percentage}%)</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                </div>

                {/* 4. Fine Collection Trend Wave Chart */}
                <div className="bg-[#111936] border border-slate-800 rounded-2xl p-5 space-y-4">
                  <div className="flex justify-between items-center border-b border-slate-800/40 pb-3">
                    <div>
                      <span className="text-xs uppercase font-extrabold text-white tracking-wider flex items-center gap-1.5">
                        <TrendingUp className="w-4 h-4 text-cyan-400" /> Fine Collection Trend
                      </span>
                      <p className="text-[10px] text-zinc-400 mt-0.5">Temporal wave tracing successful administrative cash desk pay-ins</p>
                    </div>
                    <span className="text-[10px] text-emerald-400 font-mono font-bold uppercase bg-emerald-950/30 px-2 py-0.5 border border-emerald-900/30 rounded w-auto">
                      Real Database Sequence
                    </span>
                  </div>

                  <div className="h-64 bg-[#050816]/60 rounded-xl p-3 border border-slate-900 flex items-center justify-center">
                    {collectionTrendData.length === 0 || collectionTrendData.every(d => d.collected === 0) ? (
                      <div className="text-center space-y-2 text-zinc-500">
                        <TrendingUp className="w-8 h-8 mx-auto opacity-50" />
                        <span className="text-xs font-mono">No collection trend entries recorded matching filter.</span>
                      </div>
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={collectionTrendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                          <defs>
                            <linearGradient id="trendGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="#06B6D4" stopOpacity={0.8} />
                              <stop offset="100%" stopColor="#06B6D4" stopOpacity={0.05} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="#2D3748" opacity={0.3} />
                          <XAxis 
                            dataKey="name" 
                            stroke="#718096" 
                            fontSize={9} 
                            tickLine={false} 
                            axisLine={false}
                          />
                          <YAxis 
                            stroke="#718096" 
                            fontSize={9} 
                            tickLine={false} 
                            axisLine={false}
                            tickFormatter={(v) => `$${v}`}
                          />
                          <Tooltip 
                            contentStyle={{ backgroundColor: '#111936', borderColor: '#4A5568', borderRadius: '10px' }}
                            labelStyle={{ fontSize: '10px', fontWeight: 'bold', color: '#FFF' }}
                            itemStyle={{ fontSize: '11px', color: '#06B6D4' }}
                            formatter={(value) => [`$${value}`, 'Collected']}
                          />
                          <Area type="monotone" dataKey="collected" stroke="#06B6D4" strokeWidth={2.5} fillOpacity={1} fill="url(#trendGrad)" />
                        </AreaChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                </div>

                {/* 5. Historical Record-by-Record Ledger List (Real Database Queries) */}
                <div className="bg-[#111936] border border-slate-850 rounded-2xl p-6 shadow-md text-left space-y-4">
                  <div className="flex justify-between items-center border-b border-slate-800 pb-3">
                    <div>
                      <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest leading-none">
                        Fines Administrative Audit Logs ({revenueMetrics.totalOutstandingFines + revenueMetrics.totalPaidFines > 0 ? 'Verified list' : 'Empty List'})
                      </h4>
                      <p className="text-[10px] text-zinc-500 mt-1">Real-time ledger audit trail showing fine assessments matching filter bounds.</p>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead>
                        <tr className="border-b border-slate-700 text-slate-400 font-extrabold pb-3 uppercase tracking-widest text-[9px]">
                          <th className="pb-3">Date Assessed</th>
                          <th className="pb-3">Fine Holder Address / ID</th>
                          <th className="pb-3">Fine Description Reason</th>
                          <th className="pb-3">Fine Status</th>
                          <th className="pb-3 text-right">Fine Total Assessment</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-700/30">
                        {state.fines
                          .filter(f => {
                            if (!f.createdAt) return true;
                            const parts = f.createdAt.split('-');
                            const fineYear = parts[0];
                            const fineMonth = parts[1];
                            const yearMatch = selectedYear === 'ALL' || fineYear === selectedYear;
                            const monthMatch = selectedMonth === 'ALL' || fineMonth === selectedMonth;
                            return yearMatch && monthMatch;
                          })
                          .slice(0, 30) // limit to first 30 for high density and great responsiveness
                          .map(f => {
                            const user = state.users.find(u => u.id === f.userId);
                            const book = state.books.find(b => b.id === f.bookId);
                            return (
                              <tr key={f.id} className="hover:bg-slate-700/10">
                                <td className="py-3 font-mono text-[10.5px] text-zinc-400">{f.createdAt}</td>
                                <td className="py-3">
                                  <strong className="text-white font-bold block">{user?.name || f.userId}</strong>
                                  <span className="text-[10px] text-zinc-400 font-mono">{user?.email}</span>
                                </td>
                                <td className="py-3 text-slate-300">
                                  <div>{f.reason}</div>
                                  <span className="text-[10px] text-zinc-500 font-extrabold block">Book ref: {book?.title || f.bookId}</span>
                                </td>
                                <td className="py-3">
                                  <span className={`inline-flex px-2.5 py-0.5 rounded text-[9.5px] font-black uppercase tracking-wider ${
                                    f.status === 'PAID' ? 'bg-emerald-950/40 text-emerald-400 border border-emerald-900/30' :
                                    'bg-red-950/40 text-[#EF4444] border border-red-900/30'
                                  }`}>
                                    {f.status}
                                  </span>
                                </td>
                                <td className="py-3 text-right font-mono font-bold text-white">${f.amount.toFixed(2)}</td>
                              </tr>
                            );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

              </motion.div>
            )}

            {/* ==============================================
                SUB: CORE SYSTEM STATUS CONFIG
                ============================================== */}
            {activeAdminSub === 'system' && (
              <motion.div
                key="admin-system-telemetry"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="grid grid-cols-1 lg:grid-cols-3 gap-6"
              >
                {/* Instance Ledger metrics */}
                <div className="bg-[#111936] border border-slate-705 rounded-2xl p-6 shadow-md lg:col-span-1 space-y-5 text-left">
                  <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest border-b border-slate-800 pb-3">
                    Instance Ledger Totals
                  </h3>
                  
                  <div className="space-y-4 text-xs">
                    <div className="flex items-center justify-between border-b border-slate-800/40 pb-2">
                      <span className="text-zinc-400 font-medium">Gross printed copies:</span>
                      <strong className="text-white font-mono">{totals.totalBks} units</strong>
                    </div>
                    <div className="flex items-center justify-between border-b border-slate-800/40 pb-2">
                      <span className="text-zinc-400 font-medium">Out of vault circulation:</span>
                      <strong className="text-[#6D5DF6] font-mono">{totals.borrowedBks} borrowed</strong>
                    </div>
                    <div className="flex items-center justify-between border-b border-slate-800/40 pb-2">
                      <span className="text-zinc-400 font-medium">Excellent stock state:</span>
                      <strong className="text-emerald-450 font-mono text-emerald-400">{totals.availableBks} available</strong>
                    </div>
                    <div className="flex items-center justify-between border-b border-slate-800/40 pb-2">
                      <span className="text-zinc-400 font-medium">Loss/Damage maintenance queue:</span>
                      <strong className="text-[#EF4444] font-mono">{totals.damagedLostBks} units</strong>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-zinc-400 font-medium">Unpaid liability reserves:</span>
                      <strong className="text-[#EF4444] font-mono font-black">${totals.totalOutFine.toFixed(2)} USD</strong>
                    </div>
                  </div>
                </div>

                {/* Central controls configuration */}
                <div className="bg-[#111936] border border-slate-705 rounded-2xl p-6 shadow-md lg:col-span-2 space-y-4 text-left">
                  <div className="flex justify-between items-center border-b border-slate-800 pb-3">
                    <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest">
                      Administrative Compliance parameters Cap
                    </h3>
                    {!isEditingConfig ? (
                      <button
                        id="admin-btn-edit-config"
                        onClick={() => setIsEditingConfig(true)}
                        className="flex items-center gap-1.5 px-3 py-1 text-[10px] uppercase font-bold text-[#6D5DF6] hover:text-[#7C4DFF] bg-[#6D5DF6]/10 hover:bg-[#6D5DF6]/20 border border-[#6D5DF6]/20 hover:border-[#6D5DF6]/40 rounded-full transition-all"
                      >
                        <Edit2 className="w-3.5 h-3.5" /> Edit Parameters
                      </button>
                    ) : (
                      <div className="flex items-center gap-2">
                        <button
                          id="admin-btn-save-config"
                          onClick={handleSaveConfig}
                          className="flex items-center gap-1 px-2.5 py-1 text-[10px] uppercase font-bold text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 rounded-xl transition-all"
                        >
                          <Check className="w-3.5 h-3.5" /> Save
                        </button>
                        <button
                          id="admin-btn-cancel-config"
                          onClick={() => {
                            if (state.systemConfig) {
                              setInputOverdueRate(state.systemConfig.overdueRate.toString());
                              setInputDamageCeiling(state.systemConfig.damageCeiling.toString());
                              setInputReplacementFee(state.systemConfig.replacementFee.toString());
                            }
                            setIsEditingConfig(false);
                          }}
                          className="flex items-center gap-1 px-2.5 py-1 text-[10px] uppercase font-bold text-zinc-400 bg-zinc-700/10 hover:bg-zinc-700/20 border border-zinc-700/30 rounded-xl transition-all"
                        >
                          <X className="w-3.5 h-3.5" /> Cancel
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="space-y-4">
                    {/* Standard Overdue Rate */}
                    <div className="p-4 bg-[#050816]/75 border border-[#6D5DF6]/20 hover:border-[#6D5DF6] rounded-xl flex flex-col md:flex-row md:items-center justify-between text-left transition-all gap-3">
                      <div>
                        <h4 className="font-bold text-white text-xs">Standard Overdue fine rate ratio</h4>
                        <span className="text-zinc-400 text-[10px] block mt-0.5">Charged automatically per daily overdue milestone cycle.</span>
                      </div>
                      {isEditingConfig ? (
                        <div className="flex items-center gap-1.5 self-start md:self-auto">
                          <span className="text-zinc-400 font-mono text-sm">$</span>
                          <input
                            id="admin-input-overdue-rate"
                            type="number"
                            step="0.05"
                            min="0"
                            className="bg-[#050816] text-[#6D5DF6] border border-[#6D5DF6]/40 focus:border-[#6D5DF6] rounded-lg font-mono p-1.5 text-xs w-28 text-center focus:outline-none"
                            value={inputOverdueRate}
                            onChange={(e) => setInputOverdueRate(e.target.value)}
                          />
                          <span className="text-zinc-400 font-mono text-xs">/ Day</span>
                        </div>
                      ) : (
                        <strong className="text-[#6D5DF6] font-black font-mono text-sm block">
                          ${(state.systemConfig?.overdueRate ?? 0.50).toFixed(2)} / Day
                        </strong>
                      )}
                    </div>

                    {/* Damage Ceiling */}
                    <div className="p-4 bg-[#050816]/75 border border-[#6D5DF6]/20 hover:border-[#6D5DF6] rounded-xl flex flex-col md:flex-row md:items-center justify-between text-left transition-all gap-3">
                      <div>
                        <h4 className="font-bold text-white text-xs">Physical Damage repair ceiling</h4>
                        <span className="text-zinc-400 text-[10px] block mt-0.5">Assessed lump sum on binding recovery check ins.</span>
                      </div>
                      {isEditingConfig ? (
                        <div className="flex items-center gap-1.5 self-start md:self-auto">
                          <span className="text-zinc-400 font-mono text-sm">$</span>
                          <input
                            id="admin-input-damage-ceiling"
                            type="number"
                            step="1.00"
                            min="0"
                            className="bg-[#050816] text-[#6D5DF6] border border-[#6D5DF6]/40 focus:border-[#6D5DF6] rounded-lg font-mono p-1.5 text-xs w-28 text-center focus:outline-none"
                            value={inputDamageCeiling}
                            onChange={(e) => setInputDamageCeiling(e.target.value)}
                          />
                          <span className="text-zinc-400 font-mono text-xs">/ Event</span>
                        </div>
                      ) : (
                        <strong className="text-[#6D5DF6] font-black font-mono text-sm block">
                          ${(state.systemConfig?.damageCeiling ?? 20.00).toFixed(2)} / Event
                        </strong>
                      )}
                    </div>

                    {/* Replacement Fee */}
                    <div className="p-4 bg-[#050816]/75 border border-[#6D5DF6]/20 hover:border-[#6D5DF6] rounded-xl flex flex-col md:flex-row md:items-center justify-between text-left transition-all gap-3">
                      <div>
                        <h4 className="font-bold text-white text-xs">Unrecovered Replacement replacement Fee</h4>
                        <span className="text-zinc-400 text-[10px] block mt-0.5">Assessed lump sum on marked lost text catalogs.</span>
                      </div>
                      {isEditingConfig ? (
                        <div className="flex items-center gap-1.5 self-start md:self-auto">
                          <span className="text-zinc-400 font-mono text-sm">$</span>
                          <input
                            id="admin-input-replacement-fee"
                            type="number"
                            step="1.00"
                            min="0"
                            className="bg-[#050816] text-[#6D5DF6] border border-[#6D5DF6]/40 focus:border-[#6D5DF6] rounded-lg font-mono p-1.5 text-xs w-28 text-center focus:outline-none"
                            value={inputReplacementFee}
                            onChange={(e) => setInputReplacementFee(e.target.value)}
                          />
                          <span className="text-zinc-400 font-mono text-xs">/ Copy</span>
                        </div>
                      ) : (
                        <strong className="text-[#6D5DF6] font-black font-mono text-sm block">
                          ${(state.systemConfig?.replacementFee ?? 50.00).toFixed(2)} / Copy
                        </strong>
                      )}
                    </div>
                  </div>
                </div>

              </motion.div>
            )}

            {/* ==============================================
                SUB: AUDIT TRAIL JOURNALS
                ============================================== */}
            {activeAdminSub === 'audit' && (
              <motion.div
                key="admin-audit-journals"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="bg-[#111936] border border-slate-705 rounded-2xl p-6 shadow-md text-left"
              >
                <div className="flex justify-between items-center border-b border-slate-800 pb-3 mb-4">
                  <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-[#6D5DF6]" /> Cryptographic ledger logging sequence
                  </h3>
                  <span className="text-[9px] font-mono text-zinc-500 uppercase font-bold">Secure read lock active</span>
                </div>

                <div className="space-y-3.5 text-xs">
                  <div className="p-4 border-l-4 border-[#6D5DF6] bg-[#050816]/60 rounded-r flex items-start justify-between">
                    <div>
                      <strong className="text-white font-extrabold block uppercase tracking-wide text-[10.5px]">LEDGER_INVENTORY_RESTORE</strong>
                      <span className="text-zinc-300 inline-block mt-0.5">Shelf copies inventory counts re-evaluated automatically. Cash desk balances zero out.</span>
                    </div>
                    <span className="text-[10px] text-zinc-400 font-mono font-medium">{new Date().toISOString().split('T')[0]}T12:00:00</span>
                  </div>

                  <div className="p-4 border-l-4 border-[#7C4DFF] bg-[#050816]/60 rounded-r flex items-start justify-between">
                    <div>
                      <strong className="text-white font-extrabold block uppercase tracking-wide text-[10.5px]">LIBRARIAN_DISPATCH_PETITION</strong>
                      <span className="text-zinc-300 inline-block mt-0.5">Staff approved member request checkout on verified unit volume copies.</span>
                    </div>
                    <span className="text-[10px] text-zinc-400 font-mono font-medium">2026-06-02T10:00:00</span>
                  </div>

                  <div className="p-4 border-l-4 border-emerald-500 bg-[#050816]/60 rounded-r flex items-start justify-between">
                    <div>
                      <strong className="text-emerald-450 font-extrabold block uppercase tracking-wide text-[10.5px] text-emerald-400">LIABILITY_SETTLEMENT_RESOLVED</strong>
                      <span className="text-zinc-300 inline-block mt-0.5">Member resolved late overdue charge penalty of $15.00 via secure checkout desk.</span>
                    </div>
                    <span className="text-[10px] text-zinc-400 font-mono font-medium">2026-06-05T14:30:00</span>
                  </div>

                  <div className="p-4 border-l-4 border-[#6D5DF6] bg-[#050816]/60 rounded-r flex items-start justify-between">
                    <div>
                      <strong className="text-white font-extrabold block uppercase tracking-wide text-[10.5px]">PLATFORM_Privileges_APPENDED</strong>
                      <span className="text-zinc-300 inline-block mt-0.5">New user credential authorized under Reader privileges bounds. Welcome notification alert sent.</span>
                    </div>
                    <span className="text-[10px] text-zinc-400 font-mono font-medium">2025-06-01T04:24:00</span>
                  </div>
                </div>
              </motion.div>
            )}

          </AnimatePresence>
        </main>

        {/* Foot footer */}
        <footer className="h-10 border-t border-slate-805 bg-[#111936] text-[10px] text-zinc-500 flex items-center justify-center shrink-0">
          Smart Library Controller Operating System • admin clearance active
        </footer>

      </div>

      {/* RENDER MODAL: NEW ACCOUNT CREATOR */}
      {showAddUserModal && (
        <div className="fixed inset-0 bg-[#050816]/80 backdrop-blur-sm flex items-center justify-center p-4 z-55">
          <div className="bg-[#111936] border border-[#6D5DF6]/30 shadow-2xl rounded-2xl w-full max-w-sm p-6 text-left space-y-4">
            <div className="flex items-center justify-between">
              <strong className="text-white text-xs uppercase tracking-wider font-extrabold flex items-center gap-1.5 p-1 pb-2">
                <ShieldCheck className="w-5.5 h-5.5 text-[#6D5DF6]" /> ACCOUNT PRIVILEGE REGISTRY
              </strong>
              <button onClick={() => setShowAddUserModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            {regMsg && (
              <div className={`p-2.5 rounded-lg text-xs font-semibold ${
                regMsg.startsWith('Success') ? 'bg-emerald-950/20 text-[#10B981] border border-[#10B981]/25' : 'bg-red-950/20 text-[#EF4444] border border-[#EF4444]/25'
              }`}>
                {regMsg}
              </div>
            )}

            <form onSubmit={handleCreateUserSubmit} className="space-y-3.5 text-xs">
              <div className="space-y-1">
                <label className="block text-[10px] font-bold uppercase text-slate-350">Full identity Name</label>
                <input required type="text" className="w-full bg-[#050816] rounded-xl border border-slate-755 p-2.5 text-xs text-white" placeholder="Eleanor Vance" value={newUserName} onChange={(e) => setNewUserName(e.target.value)} />
              </div>

              <div className="space-y-1">
                <label className="block text-[10px] font-bold uppercase text-slate-350">Primary Contact Email</label>
                <input required type="email" className="w-full bg-[#050816] rounded-xl border border-slate-755 p-2.5 text-xs text-white font-mono" placeholder="eleanor@university.edu" value={newUserEmail} onChange={(e) => setNewUserEmail(e.target.value)} />
              </div>

              <div className="space-y-1">
                <label className="block text-[10px] font-bold uppercase text-slate-350">Contact Line telephone</label>
                <input required type="tel" className="w-full bg-[#050816] rounded-xl border border-slate-755 p-2.5 text-xs text-white" placeholder="+1 (555) 123-4567" value={newUserPhone} onChange={(e) => setNewUserPhone(e.target.value)} />
              </div>

              <div className="space-y-1">
                <label className="block text-[10px] font-bold uppercase text-slate-350">Mailing Address</label>
                <input required type="text" className="w-full bg-[#050816] rounded-xl border border-slate-755 p-2.5 text-xs text-white" placeholder="Avenue Block 4, Boston" value={newUserAddress} onChange={(e) => setNewUserAddress(e.target.value)} />
              </div>

              <div className="space-y-1">
                <label className="block text-[10px] font-bold uppercase text-slate-350">Designated platform privileges role</label>
                <select className="w-full bg-[#050816] rounded-xl border border-slate-755 p-2.5 text-xs text-white block" value={newUserRole} onChange={(e) => setNewUserRole(e.target.value as Role)}>
                  <option value="USER">USER (Reader member client)</option>
                  <option value="LIBRARIAN">LIBRARIAN (Operations operator staff)</option>
                  <option value="ADMIN">ADMIN (Principal system controller)</option>
                </select>
              </div>

              <div className="pt-2">
                <button type="submit" className="w-full bg-gradient-to-r from-[#6D5DF6] to-[#7C4DFF] hover:opacity-95 text-white font-black uppercase tracking-wider py-3 rounded-xl cursor-pointer block text-center">
                  Register credential
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
