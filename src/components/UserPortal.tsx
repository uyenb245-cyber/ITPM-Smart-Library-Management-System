/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from 'react';
import { useDatabase } from '../context/DatabaseContext';
import { Book, BorrowRecord, Fine, Notification } from '../types';
import { 
  BookOpen, LayoutDashboard, Database, History, CreditCard, 
  User as UserIcon, LogOut, Bell, Search, Filter, ArrowUpDown, 
  CheckCircle, AlertTriangle, Clock, X, ChevronRight, MapPin, 
  Phone, Calendar, Star, Receipt, ArrowLeft, Heart, Sparkles, HelpCircle, CheckCircle2, ShieldAlert
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface UserPortalProps {
  activeSubPath: string; // 'dashboard' | 'books' | 'book-detail' | 'borrowings' | 'history' | 'favorites' | 'fines' | 'notifications' | 'profile'
  selectedBookId?: string;
  onNavigate: (hashPath: string) => void;
}

export const UserPortal: React.FC<UserPortalProps> = ({ activeSubPath, selectedBookId, onNavigate }) => {
  const { 
    state, 
    currentUser, 
    logout, 
    submitBorrowRequest, 
    payFine, 
    markNotificationsAsRead, 
    clearNotifications,
    updateUser
  } = useDatabase();

  // Local state for favorites (persisted in localStorage specific to the active user)
  const [favorites, setFavorites] = useState<string[]>(() => {
    if (!currentUser) return [];
    try {
      const stored = localStorage.getItem(`lib_favs_${currentUser.id}`);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  // Sync favorites when user switches
  useEffect(() => {
    if (currentUser) {
      try {
        const stored = localStorage.getItem(`lib_favs_${currentUser.id}`);
        setFavorites(stored ? JSON.parse(stored) : []);
      } catch {
        setFavorites([]);
      }
    }
  }, [currentUser]);

  // Save favorites helper
  const toggleFavorite = (bookId: string) => {
    if (!currentUser) return;
    const isFav = favorites.includes(bookId);
    let updated: string[];
    if (isFav) {
      updated = favorites.filter(id => id !== bookId);
    } else {
      updated = [...favorites, bookId];
    }
    setFavorites(updated);
    localStorage.setItem(`lib_favs_${currentUser.id}`, JSON.stringify(updated));
  };

  const [notifDropdownOpen, setNotifDropdownOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('ALL');
  const [sortBy, setSortBy] = useState<'title' | 'newest'>('title');

  // Fine Payment Modal state
  const [selectedFineToPay, setSelectedFineToPay] = useState<Fine | null>(null);
  const [cardHolder, setCardHolder] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [paymentNotes, setPaymentNotes] = useState('');
  const [paymentSuccessMsg, setPaymentSuccessMsg] = useState('');
  const [isPayingNow, setIsPayingNow] = useState(false);

  // Book Detail Notification
  const [borrowRequestStatus, setBorrowRequestStatus] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  // Profile editing state
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editName, setEditName] = useState(currentUser?.name || '');
  const [editPhone, setEditPhone] = useState(currentUser?.phone || '');
  const [editAddress, setEditAddress] = useState(currentUser?.address || '');

  useEffect(() => {
    if (currentUser) {
      setEditName(currentUser.name);
      setEditPhone(currentUser.phone);
      setEditAddress(currentUser.address);
    }
  }, [currentUser, isEditingProfile]);

  // Mobile sidebar overlay control
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (!currentUser) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#050816] text-white">
        <div className="p-8 bg-[#111936] rounded-2xl shadow-xl border border-[#6D5DF6]/20 text-center max-w-sm">
          <AlertTriangle className="w-12 h-12 text-[#F59E0B] mx-auto mb-4 animate-bounce" />
          <h2 className="text-xl font-bold text-white mb-2">Access Restrict</h2>
          <p className="text-xs text-slate-300 mb-6 leading-relaxed">Your active identity could not be verified. Please authenticate to open the Member Gateway.</p>
          <button onClick={() => onNavigate('#/login')} className="px-6 py-3 bg-gradient-to-r from-[#6D5DF6] to-[#7C4DFF] text-white rounded-xl text-xs font-bold uppercase tracking-wider hover:opacity-90 transition-all cursor-pointer">
            Sign In Now
          </button>
        </div>
      </div>
    );
  }

  // Statistics calculation
  const myBorrowRequests = useMemo(() => {
    return state.borrowRequests.filter(req => req.userId === currentUser.id);
  }, [state.borrowRequests, currentUser.id]);

  const myBorrowRecords = useMemo(() => {
    return state.borrowRecords.filter(rec => rec.userId === currentUser.id);
  }, [state.borrowRecords, currentUser.id]);

  const activeHoldings = useMemo(() => {
    return myBorrowRecords.filter(rec => rec.status === 'BORROWED');
  }, [myBorrowRecords]);

  const pendingRequests = useMemo(() => {
    return myBorrowRequests.filter(req => req.status === 'PENDING');
  }, [myBorrowRequests]);

  const overdueRecs = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    return activeHoldings.filter(rec => rec.dueDate < today);
  }, [activeHoldings]);

  const unpaidFines = useMemo(() => {
    return state.fines.filter(f => f.userId === currentUser.id && f.status === 'UNPAID');
  }, [state.fines, currentUser.id]);

  const totalOutstandingFine = useMemo(() => {
    return unpaidFines.reduce((sum, f) => sum + f.amount, 0);
  }, [unpaidFines]);

  // Notifications filtering
  const myNotifications = useMemo(() => {
    return state.notifications.filter(n => n.userId === currentUser.id);
  }, [state.notifications, currentUser.id]);

  const unreadNotificationCount = useMemo(() => {
    return myNotifications.filter(n => !n.read).length;
  }, [myNotifications]);

  // Categories list
  const categories = useMemo(() => {
    const cats = new Set(state.books.map(b => b.category));
    return ['ALL', ...Array.from(cats)];
  }, [state.books]);

  // Catalog filtering & sorting
  const filteredBooks = useMemo(() => {
    return state.books
      .filter(book => {
        const matchesSearch = book.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                              book.author.toLowerCase().includes(searchQuery.toLowerCase()) ||
                              book.isbn.includes(searchQuery);
        const matchesCategory = filterCategory === 'ALL' || book.category === filterCategory;
        
        return matchesSearch && matchesCategory;
      })
      .sort((a, b) => {
        if (sortBy === 'title') {
          return a.title.localeCompare(b.title);
        } else {
          return b.publishYear - a.publishYear;
        }
      });
  }, [state.books, searchQuery, filterCategory, sortBy]);

  // Handles requesting a book borrow inside details screen
  const handleRequestBorrow = (bookId: string) => {
    const res = submitBorrowRequest(bookId);
    if (res.success) {
      setBorrowRequestStatus({ type: 'success', msg: res.message });
    } else {
      setBorrowRequestStatus({ type: 'error', msg: res.message });
    }
  };

  // Handles paying fine
  const submitFinePayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFineToPay) return;
    setIsPayingNow(true);
    
    setTimeout(() => {
      payFine(selectedFineToPay.id, selectedFineToPay.amount, paymentNotes || 'Credit checkout payment');
      setPaymentSuccessMsg(`Payment Confirmed! Settle successful for fine item fn-${selectedFineToPay.id}.`);
      setIsPayingNow(false);
      
      setTimeout(() => {
        setSelectedFineToPay(null);
        setPaymentSuccessMsg('');
        setCardHolder('');
        setCardNumber('');
        setCardExpiry('');
        setCardCvv('');
        setPaymentNotes('');
      }, 2000);
    }, 1500);
  };

  // Switch Sub-page navigation easily helper
  const navigateToSub = (sub: string) => {
    setMobileMenuOpen(false);
    onNavigate(`#/user/${sub}`);
  };

  return (
    <div id="user-layout-container" className="min-h-screen bg-[#050816] flex text-white font-sans antialiased relative">
      
      {/* Background Visual lights */}
      <div className="absolute top-10 left-10 w-80 h-80 rounded-full bg-[#6D5DF6]/5 blur-[90px] pointer-events-none"></div>
      <div className="absolute bottom-10 right-10 w-80 h-80 rounded-full bg-[#7C4DFF]/5 blur-[90px] pointer-events-none"></div>

      {/* Sidebar navigation */}
      <aside className={`w-64 bg-[#111936] text-white shrink-0 flex flex-col border-r border-[#6D5DF6]/15 z-30 transition-transform md:translate-x-0 fixed md:relative h-full ${
        mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
      }`}>
        <div className="p-6 border-b border-[#6D5DF6]/15">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-tr from-[#6D5DF6] to-[#7C4DFF] rounded-xl flex items-center justify-center shadow-md shadow-[#6D5DF6]/20">
              <BookOpen className="w-5.5 h-5.5 text-white" />
            </div>
            <div className="text-left">
              <h1 className="text-xs font-extrabold uppercase tracking-widest text-white leading-tight">SMART LIBRARY</h1>
              <span className="text-[10px] text-[#6D5DF6] font-bold uppercase tracking-widest block mt-0.5">Reader Member</span>
            </div>
          </div>
        </div>

        {/* User Identity short-state card in sidebar */}
        <div className="p-4 border-b border-[#6D5DF6]/10 flex items-center gap-3 bg-[#050816]/30 text-left">
          <div className="w-9 h-9 rounded-xl bg-[#6D5DF6] text-white flex items-center justify-center font-bold text-sm uppercase">
            {currentUser.name.split(' ').map(n=>n[0]).join('')}
          </div>
          <div className="min-w-0">
            <h4 className="text-xs font-bold text-white truncate">{currentUser.name}</h4>
            <span className="text-[9px] text-zinc-400 font-mono block truncate">{currentUser.email}</span>
          </div>
        </div>

        {/* Sidebar Nav Links */}
        <nav id="user-sidebar-nav" className="flex-1 p-4 space-y-1">
          <button
            onClick={() => navigateToSub('dashboard')}
            className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-xs uppercase tracking-wider font-bold transition-all cursor-pointer ${
              activeSubPath === 'dashboard' ? 'bg-[#6D5DF6] text-white shadow-md' : 'text-slate-400 hover:bg-[#050816]/50 hover:text-white'
            }`}
          >
            <LayoutDashboard className="w-4.5 h-4.5" />
            Dashboard
          </button>

          <button
            onClick={() => navigateToSub('books')}
            className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-xs uppercase tracking-wider font-bold transition-all cursor-pointer ${
              activeSubPath === 'books' || activeSubPath === 'book-detail' ? 'bg-[#6D5DF6] text-white shadow-md' : 'text-slate-400 hover:bg-[#050816]/50 hover:text-white'
            }`}
          >
            <Database className="w-4.5 h-4.5" />
            Browse Books
          </button>

          <button
            onClick={() => navigateToSub('borrowings')}
            className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-xs uppercase tracking-wider font-bold transition-all cursor-pointer ${
              activeSubPath === 'borrowings' ? 'bg-[#6D5DF6] text-white shadow-md' : 'text-slate-400 hover:bg-[#050816]/50 hover:text-white'
            }`}
          >
            <Clock className="w-4.5 h-4.5" />
            My Borrowings 
            {activeHoldings.length > 0 && (
              <span className="ml-auto bg-[#EF4444] text-white font-mono text-[9px] font-black px-1.5 py-0.5 rounded-full">{activeHoldings.length}</span>
            )}
          </button>

          <button
            onClick={() => navigateToSub('history')}
            className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-xs uppercase tracking-wider font-bold transition-all cursor-pointer ${
              activeSubPath === 'history' ? 'bg-[#6D5DF6] text-white shadow-md' : 'text-slate-400 hover:bg-[#050816]/50 hover:text-white'
            }`}
          >
            <History className="w-4.5 h-4.5" />
            Borrow History
          </button>

          <button
            onClick={() => navigateToSub('favorites')}
            className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-xs uppercase tracking-wider font-bold transition-all cursor-pointer ${
              activeSubPath === 'favorites' ? 'bg-[#6D5DF6] text-white shadow-md' : 'text-slate-400 hover:bg-[#050816]/50 hover:text-white'
            }`}
          >
            <Heart className="w-4.5 h-4.5 text-rose-500 fill-rose-500" />
            Favorites
            {favorites.length > 0 && (
              <span className="ml-auto bg-[#6D5DF6]/20 text-[#6D5DF6] font-mono text-[10px] font-bold px-2 py-0.5 rounded-full">{favorites.length}</span>
            )}
          </button>

          <button
            onClick={() => navigateToSub('fines')}
            className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-xs uppercase tracking-wider font-bold transition-all cursor-pointer ${
              activeSubPath === 'fines' ? 'bg-[#6D5DF6] text-white shadow-md' : 'text-slate-400 hover:bg-[#050816]/50 hover:text-white'
            }`}
          >
            <CreditCard className="w-4.5 h-4.5" />
            My Fines
            {totalOutstandingFine > 0 && (
              <span className="ml-auto bg-[#EF4444] text-white font-mono text-[9px] font-black px-1.5 py-0.5 rounded-full">${totalOutstandingFine.toFixed(0)}</span>
            )}
          </button>

          <button
            onClick={() => navigateToSub('notifications')}
            className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-xs uppercase tracking-wider font-bold transition-all cursor-pointer ${
              activeSubPath === 'notifications' ? 'bg-[#6D5DF6] text-white shadow-md' : 'text-slate-400 hover:bg-[#050816]/50 hover:text-white'
            }`}
          >
            <Bell className="w-4.5 h-4.5" />
            Notifications
            {unreadNotificationCount > 0 && (
              <span className="ml-auto bg-[#EF4444] text-white font-mono text-[9px] font-black px-1.5 py-0.5 rounded-full">{unreadNotificationCount}</span>
            )}
          </button>

          <button
            onClick={() => navigateToSub('profile')}
            className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-xs uppercase tracking-wider font-bold transition-all cursor-pointer ${
              activeSubPath === 'profile' ? 'bg-[#6D5DF6] text-white shadow-md' : 'text-slate-400 hover:bg-[#050816]/50 hover:text-white'
            }`}
          >
            <UserIcon className="w-4.5 h-4.5" />
            My Profile Card
          </button>
        </nav>

        {/* Logout at bottom */}
        <div className="p-4 border-t border-[#6D5DF6]/15">
          <button
            onClick={() => {
              logout();
              onNavigate('#/');
            }}
            className="w-full flex items-center justify-center gap-2.5 px-4 py-3 border border-[#EF4444]/30 hover:bg-[#EF4444]/10 rounded-xl text-xs font-bold uppercase tracking-wider text-[#EF4444] transition-all cursor-pointer"
          >
            <LogOut className="w-4.5 h-4.5" />
            Disconnect Vault
          </button>
        </div>
      </aside>

      {/* Main Workspace Frame container */}
      <div className="flex-1 min-w-0 flex flex-col justify-between overflow-x-hidden relative h-screen">
        
        {/* Dynamic Header */}
        <header className="h-20 border-b border-[#6D5DF6]/15 bg-[#111936]/80 backdrop-blur-md px-6 flex items-center justify-between sticky top-0 z-20 shrink-0">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 bg-[#111936] border border-[#6D5DF6]/25 rounded-md text-slate-350"
            >
              <Database className="w-5 h-5 text-white" />
            </button>
            <div className="text-left">
              <span className="text-[10px] text-[#6D5DF6] font-mono tracking-widest uppercase block">Gateway System</span>
              <h2 className="text-sm font-bold uppercase text-white tracking-wider">
                {activeSubPath === 'dashboard' && 'Welcome Desk Dashboard'}
                {activeSubPath === 'books' && 'Academic Shelf Catalog'}
                {activeSubPath === 'book-detail' && 'Resource Spec Parameters'}
                {activeSubPath === 'borrowings' && 'Active Checked Out Materials'}
                {activeSubPath === 'history' && 'Historic Checkout Ledger'}
                {activeSubPath === 'favorites' && 'Bookmarked Favorites'}
                {activeSubPath === 'fines' && 'Liability & Settle Desk'}
                {activeSubPath === 'notifications' && 'System Clearance Alerts'}
                {activeSubPath === 'profile' && 'Verified Profile Badge'}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-4">
            
            {/* Quick switcher to landing */}
            <button
              onClick={() => onNavigate('#/')}
              className="text-[10px] uppercase font-bold text-slate-400 hover:text-white transition-colors bg-[#050816] px-3.5 py-2 rounded-xl border border-slate-700/50"
            >
              Public Hub
            </button>

            {/* Notification bell inside header with dropdown toggle */}
            <div className="relative">
              <button
                id="btn-toggle-notifs"
                onClick={() => {
                  setNotifDropdownOpen(!notifDropdownOpen);
                  if (!notifDropdownOpen) markNotificationsAsRead();
                }}
                className="p-2.5 bg-[#111936] hover:bg-[#111936]/70 border border-[#6D5DF6]/20 hover:border-[#6D5DF6] rounded-xl text-slate-200 transition-all relative cursor-pointer"
              >
                <Bell className="w-4.5 h-4.5 animate-swing" />
                {unreadNotificationCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-[#EF4444] rounded-full animate-pulse border border-[#111936]"></span>
                )}
              </button>

              {/* Popover notifications */}
              {notifDropdownOpen && (
                <div className="absolute right-0 mt-3 w-80 bg-[#111936] rounded-2xl border border-[#6D5DF6]/20 shadow-2xl overflow-hidden text-left z-50">
                  <div className="p-4 bg-[#050816]/60 border-b border-[#6D5DF6]/15 flex items-center justify-between">
                    <span className="text-xs font-bold text-white uppercase tracking-wider">Clearance Alerts ({unreadNotificationCount})</span>
                    <button onClick={() => setNotifDropdownOpen(false)} className="text-slate-400 hover:text-white">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-700/30">
                    {myNotifications.length === 0 ? (
                      <div className="p-8 text-center text-slate-400 text-xs">
                        No notification letters received.
                      </div>
                    ) : (
                      myNotifications.slice(0, 5).map(notif => (
                        <div key={notif.id} className="p-3.5 hover:bg-slate-750/15">
                          <strong className="text-xs text-white block leading-snug">{notif.title}</strong>
                          <p className="text-[11px] text-zinc-300 mt-1 leading-relaxed">{notif.message}</p>
                          <span className="text-[9px] text-[#6D5DF6] font-mono block mt-1">{new Date(notif.createdAt).toLocaleDateString()}</span>
                        </div>
                      ))
                    )}
                  </div>
                  <div className="p-3 border-t border-[#6D5DF6]/15 bg-[#050816]/40 text-center">
                    <button onClick={() => { setNotifDropdownOpen(false); navigateToSub('notifications'); }} className="text-[10px] text-[#6D5DF6] hover:text-[#7C4DFF] uppercase font-bold tracking-widest block w-full">
                      View all notifications
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* User welcome message capsule */}
            <div className="hidden sm:flex items-center gap-2 bg-[#111936] pl-2.5 pr-4 py-1.5 rounded-xl border border-[#6D5DF6]/25">
              <div className="w-6 h-6 rounded bg-gradient-to-tr from-[#6D5DF6] to-[#7C4DFF] text-white flex items-center justify-center font-bold text-xs uppercase leading-none">
                {currentUser.name[2]}
              </div>
              <span className="text-xs font-bold text-white truncate max-w-[120px]">{currentUser.name}</span>
            </div>

          </div>
        </header>

        {/* Core Main Active Work Content */}
        <div className="flex-grow p-6 overflow-y-auto">
          
          <AnimatePresence mode="wait">
            
            {/* ====================================================
                SUB VIEW: USER DASHBOARD
                ==================================================== */}
            {activeSubPath === 'dashboard' && (
              <motion.div
                key="usr-dashboard"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-6 text-left"
              >
                {/* Welcoming Header Banner */}
                <div className="bg-gradient-to-r from-[#111936] to-[#0d1430] p-6 rounded-2xl border border-[#6D5DF6]/20 relative overflow-hidden">
                  <div className="absolute -top-12 -right-12 w-40 h-40 rounded-full bg-[#6D5DF6]/10 blur-3xl"></div>
                  
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <div className="inline-flex items-center gap-1 bg-[#10B981]/15 border border-[#10B981]/30 text-[#10B981] text-[9px] font-bold uppercase tracking-widest px-2.5 py-0.5 rounded-full mb-2">
                        <Sparkles className="w-3.5 h-3.5 text-[#10B981]/80" /> Verified Member Gateway
                      </div>
                      <h2 className="text-2xl font-black text-white uppercase tracking-tight">
                        Welcome back, {currentUser.name}!
                      </h2>
                      <p className="text-xs text-slate-300 mt-1 max-w-xl font-sans">
                        Browse active scholastic indexes, track approvals, pay liabilities, and request immediate collections right from your workspace.
                      </p>
                    </div>

                    <div className="text-left sm:text-right shrink-0">
                      <span className="block text-[10px] text-zinc-400 font-bold uppercase tracking-wider">Current Time</span>
                      <strong className="block text-sm text-white font-mono">{new Date().toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</strong>
                      {totalOutstandingFine > 0 && (
                        <span className="inline-block mt-2 px-3 py-1 bg-[#EF4444]/15 border border-[#EF4444]/30 text-[#EF4444] text-[10px] font-bold uppercase tracking-wider rounded-lg">
                          Block alert: Outstanding fine unresolved!
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* KPI Cards Grid */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  
                  {/* Card 1: Active borrowed */}
                  <div className="bg-[#111936] p-5 rounded-2xl border border-slate-700/50 flex flex-col justify-between hover:border-[#6D5DF6]/40 transition-all">
                    <div>
                      <span className="text-slate-400 uppercase tracking-widest text-[9px] font-bold block">Active Borrowed Materials</span>
                      <strong className="text-3xl font-extrabold text-white block mt-2">{activeHoldings.length}</strong>
                    </div>
                    <span className="text-[10px] text-[#6D5DF6] font-semibold mt-4 block pointer-events-none hover:underline cursor-pointer" onClick={() => navigateToSub('borrowings')}>View holdings &rarr;</span>
                  </div>

                  {/* Card 2: Pending Approval queues */}
                  <div className="bg-[#111936] p-5 rounded-2xl border border-slate-700/50 flex flex-col justify-between hover:border-[#6D5DF6]/40 transition-all">
                    <div>
                      <span className="text-slate-400 uppercase tracking-widest text-[9px] font-bold block">Pending Dispatch Requests</span>
                      <strong className="text-3xl font-extrabold text-[#7C4DFF] block mt-2">{pendingRequests.length}</strong>
                    </div>
                    <span className="text-[10px] text-slate-400 mt-4 block">Awaiting librarian check</span>
                  </div>

                  {/* Card 3: Historic checkouts */}
                  <div className="bg-[#111936] p-5 rounded-2xl border border-slate-700/50 flex flex-col justify-between hover:border-[#6D5DF6]/40 transition-all">
                    <div>
                      <span className="text-slate-400 uppercase tracking-widest text-[9px] font-bold block">Past Completed Returns</span>
                      <span className="text-3xl font-extrabold text-[#10B981] block mt-2">
                        {myBorrowRecords.filter(r => r.status === 'RETURNED').length}
                      </span>
                    </div>
                    <span className="text-[10px] text-slate-400 mt-4 block">Fully audited records</span>
                  </div>

                  {/* Card 4: Fines and liabilities */}
                  <div className="bg-[#111936] p-5 rounded-2xl border border-slate-700/50 flex flex-col justify-between hover:border-[#EF4444]/40 transition-all">
                    <div>
                      <span className="text-slate-400 uppercase tracking-widest text-[9px] font-bold block">Liability Fees Outstanding</span>
                      <strong className={`text-3xl font-extrabold block mt-2 ${totalOutstandingFine > 0 ? 'text-[#EF4444]' : 'text-slate-350'}`}>
                        ${totalOutstandingFine.toFixed(2)}
                      </strong>
                    </div>
                    <span className="text-[10px] text-[#EF4444] font-semibold mt-4 block pointer-events-none hover:underline cursor-pointer" onClick={() => navigateToSub('fines')}>Settle fines now &rarr;</span>
                  </div>

                </div>

                {/* Dashboard Center Grid: Active borrowings vs. Catalog quick search */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  
                  {/* Left Column: Active borrowings summary list */}
                  <div className="lg:col-span-2 bg-[#111936] border border-slate-700/50 rounded-2xl p-6 space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-extrabold uppercase tracking-wider text-white">Temporary Active Holdings</h3>
                      <button onClick={() => navigateToSub('borrowings')} className="text-[#6D5DF6] hover:text-[#7C4DFF] text-xs font-bold uppercase tracking-wider">All Materials &rarr;</button>
                    </div>

                    {activeHoldings.length === 0 ? (
                      <div className="py-12 border border-slate-800 rounded-xl bg-[#050816]/30 text-center text-slate-400 text-xs text-left">
                        No checked out textbooks. Use the Search section to request books.
                      </div>
                    ) : (
                      <div className="space-y-3.5">
                        {activeHoldings.map(rec => {
                          const book = state.books.find(b => b.id === rec.bookId);
                          const isOverdue = rec.dueDate < new Date().toISOString().split('T')[0];
                          return (
                            <div key={rec.id} className="flex items-center justify-between p-3 rounded-xl bg-[#050816]/50 border border-slate-850">
                              <div className="flex items-center gap-3 min-w-0">
                                <img src={book?.coverUrl} className="w-8 h-11 object-cover rounded" alt="" />
                                <div className="text-left min-w-0">
                                  <strong className="text-xs text-white block truncate">{book?.title}</strong>
                                  <span className="text-[10px] text-slate-400 block font-mono">Barcode: {rec.copyId}</span>
                                </div>
                              </div>
                              <div className="text-right shrink-0">
                                <span className="block text-[10px] text-zinc-400">Due Milestone</span>
                                <strong className={`block text-[11px] font-mono leading-none ${isOverdue ? 'text-[#EF4444] font-extrabold' : 'text-slate-200'}`}>
                                  {rec.dueDate}
                                </strong>
                                <span className={`text-[9px] font-black uppercase mt-1 inline-block px-1.5 py-0.2 rounded ${
                                  isOverdue ? 'bg-[#EF4444]/15 text-[#EF4444]' : 'bg-blue-950 text-blue-300'
                                }`}>
                                  {isOverdue ? 'Overdue penalty' : 'In Circulation'}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Right Column: Quick bookmarked links */}
                  <div className="lg:col-span-1 bg-[#111936] border border-slate-700/50 rounded-2xl p-6 space-y-4">
                    <h3 className="text-sm font-extrabold uppercase tracking-wider text-white text-left">My Bookmarked Favorites</h3>
                    
                    {favorites.length === 0 ? (
                      <div className="py-12 text-center text-slate-400 text-xs border border-slate-800 rounded-xl bg-[#050816]/30">
                        No bookmarked titles. Use the Browse shelf to favorite items.
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {favorites.slice(0, 4).map(favId => {
                          const book = state.books.find(b => b.id === favId);
                          if (!book) return null;
                          return (
                            <div key={favId} className="flex items-center gap-2.5 p-2 rounded-xl bg-[#050816]/40 hover:bg-[#050816] border border-slate-800 cursor-pointer text-left" onClick={() => onNavigate(`#/user/book/${book.id}`)}>
                              <img src={book.coverUrl} className="w-6 h-9 object-cover rounded" alt="" />
                              <div className="min-w-0 flex-1">
                                <strong className="text-xs text-white truncate block">{book.title}</strong>
                                <span className="text-[10px] text-slate-400 block truncate">{book.author}</span>
                              </div>
                              <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                </div>
              </motion.div>
            )}


            {/* ====================================================
                SUB VIEW: BROWSE BOOKS (CATALOG ARCHIVE)
                ==================================================== */}
            {activeSubPath === 'books' && (
              <motion.div
                key="usr-books"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-6 text-left"
              >
                {/* Search & filtering */}
                <div className="bg-[#111936] border border-[#6D5DF6]/15 rounded-2xl p-6 space-y-4 shadow-lg">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="relative">
                      <Search className="w-4 h-4 text-slate-450 absolute left-3 top-3.5" />
                      <input
                        type="text"
                        className="w-full bg-[#050816] rounded-xl border border-slate-700/80 pl-10 pr-4 py-2.5 text-xs text-whiteplaceholder-slate-400 focus:outline-[#6D5DF6]"
                        placeholder="Search Title, Author, ISBN..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                      />
                    </div>

                    <div className="relative">
                      <span className="absolute left-3 top-1 text-[8px] font-mono font-bold text-slate-400 uppercase tracking-widest">Classification</span>
                      <select
                        className="w-full bg-[#050816] border border-slate-700/80 rounded-xl pl-3 pr-8 py-2.5 pt-4.5 text-xs font-bold text-white"
                        value={filterCategory}
                        onChange={(e) => setFilterCategory(e.target.value)}
                      >
                        {categories.map(cat => (
                          <option key={cat} value={cat}>{cat}</option>
                        ))}
                      </select>
                    </div>

                    <div className="relative">
                      <span className="absolute left-3 top-1 text-[8px] font-mono font-bold text-slate-400 uppercase tracking-widest">Sort Metric</span>
                      <select
                        className="w-full bg-[#050816] border border-slate-700/80 rounded-xl pl-3 pr-8 py-2.5 pt-4.5 text-xs font-bold text-white"
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value as 'title' | 'newest')}
                      >
                        <option value="title">Alphabetical (A-Z)</option>
                        <option value="newest">Publish Date (Recent)</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Catalog book cards Grid */}
                {filteredBooks.length === 0 ? (
                  <div className="py-20 text-center bg-[#111936] border border-slate-800 rounded-2xl">
                    <AlertTriangle className="w-10 h-10 text-slate-400 mx-auto mb-2 animate-pulse" />
                    <h4 className="font-bold">No match on storage shelves</h4>
                    <p className="text-xs text-slate-400 mt-1">Try resizing category or keyword parameters.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                    {filteredBooks.map(book => {
                      const isFav = favorites.includes(book.id);
                      const isAvailable = book.availableCopies > 0;
                      return (
                        <div key={book.id} className="bg-[#111936] border border-slate-700/50 rounded-2xl overflow-hidden shadow-sm flex flex-col justify-between group hover:border-[#6D5DF6]/45 duration-250 relative">
                          
                          {/* Heart icon bookmark */}
                          <button 
                            onClick={(e) => { e.stopPropagation(); toggleFavorite(book.id); }}
                            className="absolute top-3 left-3 z-10 p-2 bg-[#050816]/70 hover:bg-[#050816] border border-[#6D5DF6]/10 hover:border-[#6D5DF6] rounded-xl shadow cursor-pointer transition-transform duration-200 active:scale-75"
                          >
                            <Heart className={`w-4 h-4 ${isFav ? 'text-rose-500 fill-rose-500' : 'text-slate-300'}`} />
                          </button>

                          <div>
                            <div className="h-44 bg-slate-900 overflow-hidden relative">
                              <img src={book.coverUrl} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" referrerPolicy="no-referrer" alt="" />
                              <span className="absolute top-3 right-3 text-[9px] font-bold bg-[#6D5DF6] text-white px-2.5 py-0.5 rounded-full uppercase">
                                {book.category}
                              </span>
                            </div>

                            <div className="p-4 space-y-1">
                              <span className="text-[9px] text-[#6D5DF6] font-mono tracking-wider block uppercase">ISBN: {book.isbn}</span>
                              <strong className="text-xs font-bold text-white truncate block">{book.title}</strong>
                              <span className="text-[11px] text-zinc-400 block pb-2">by {book.author}</span>
                            </div>
                          </div>

                          <div className="p-4 pt-0 space-y-3.5">
                            <div className="pt-2.5 border-t border-slate-700/50 flex items-center justify-between text-xs">
                              <span className="text-slate-400">
                                Pool: <strong className="text-white font-extrabold">{book.availableCopies}</strong> / {book.totalCopies}
                              </span>
                              <span className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded font-mono ${
                                isAvailable ? 'bg-emerald-950/40 text-emerald-400' : 'bg-red-950/40 text-red-400'
                              }`}>
                                {isAvailable ? 'Available' : 'Reserved'}
                              </span>
                            </div>

                            <button
                              onClick={() => onNavigate(`#/user/book/${book.id}`)}
                              className="text-[10px] w-full bg-[#050816] border border-[#6D5DF6]/20 hover:border-[#6D5DF6] text-white py-2.5 rounded-xl uppercase tracking-widest font-bold text-center animate-all cursor-pointer"
                            >
                              Inspect specs
                            </button>
                          </div>

                        </div>
                      );
                    })}
                  </div>
                )}
              </motion.div>
            )}


            {/* ====================================================
                SUB VIEW: BOOK DETAILS (SECURE REQUEST DESK)
                ==================================================== */}
            {activeSubPath === 'book-detail' && (() => {
              const currentBook = state.books.find(b => b.id === selectedBookId);
              if (!currentBook) {
                return (
                  <div className="py-20 text-center space-y-4">
                    <AlertTriangle className="w-12 h-12 text-zinc-500 mx-auto" />
                    <h4 className="font-bold">Book catalog information can not be retrieved</h4>
                    <button onClick={() => navigateToSub('books')} className="px-5 py-2 bg-[#6D5DF6] text-white rounded-lg text-xs font-semibold">
                      Return to Shelf Area
                    </button>
                  </div>
                );
              }

              const bookCopies = state.copies.filter(c => c.bookId === currentBook.id);
              const isAvailableOnShelf = currentBook.availableCopies > 0;
              const hasActiveRequestAlready = state.borrowRequests.some(r => r.userId === currentUser.id && r.bookId === currentBook.id && r.status === 'PENDING');
              const isFav = favorites.includes(currentBook.id);

              return (
                <motion.div
                  key="usr-book-detail"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="space-y-6 text-left max-w-5xl mx-auto"
                >
                  <div className="flex items-center justify-between">
                    <button onClick={() => navigateToSub('books')} className="inline-flex items-center gap-1.5 text-xs text-[#6D5DF6] font-bold bg-[#111936] px-4 py-2 rounded-xl border border-[#6D5DF6]/20">
                      <ArrowLeft className="w-4 h-4" /> Back to listings
                    </button>

                    <button 
                      onClick={() => toggleFavorite(currentBook.id)} 
                      className={`inline-flex items-center gap-2 px-4 py-2 border rounded-xl text-xs font-bold transition-all ${
                        isFav ? 'bg-rose-950/20 text-rose-450 border-rose-800/40' : 'bg-[#111936] text-slate-300 border-[#6D5DF6]/20'
                      }`}
                    >
                      <Heart className={`w-4 h-4 ${isFav ? 'text-rose-500 fill-rose-500' : 'text-slate-400'}`} />
                      {isFav ? 'Bookmarked' : 'Add Bookmark'}
                    </button>
                  </div>

                  {/* Core detail card layout */}
                  <div className="bg-[#111936] border border-[#6D5DF6]/20 rounded-2xl overflow-hidden grid grid-cols-1 md:grid-cols-3">
                    
                    {/* Left cover graphic */}
                    <div className="p-8 bg-[#050816]/60 flex items-center justify-center border-r border-[#6D5DF6]/15">
                      <div className="w-44 h-64 rounded-xl shadow-lg border border-[#6D5DF6]/25 overflow-hidden">
                        <img src={currentBook.coverUrl} className="w-full h-full object-cover" alt="" />
                      </div>
                    </div>

                    {/* Right information specs */}
                    <div className="md:col-span-2 p-8 flex flex-col justify-between">
                      <div>
                        
                        <div className="flex items-center gap-2 mb-2.5">
                          <span className="bg-[#6D5DF6]/10 border border-[#6D5DF6]/25 text-[#6D5DF6] font-bold uppercase tracking-wide text-[10px] px-2.5 py-0.5 rounded-full">
                            {currentBook.category}
                          </span>
                          <span className="font-mono text-xs text-zinc-400">Class/ISBN: {currentBook.isbn}</span>
                        </div>

                        <h2 className="text-2xl md:text-3xl font-black text-white uppercase">{currentBook.title}</h2>
                        <span className="text-sm font-semibold text-slate-300 block mt-1">by <strong className="text-[#6D5DF6]">{currentBook.author}</strong></span>

                        <div className="mt-4 border-t border-slate-700/50 pt-4 text-xs text-slate-300 leading-relaxed">
                          <strong className="text-white block uppercase tracking-wider text-[10px] text-[#6D5DF6] mb-1">Stewardship Synopsis</strong>
                          <p>{currentBook.description}</p>
                        </div>

                        {/* Attribute items */}
                        <div className="grid grid-cols-2 gap-4 mt-6 border-t border-slate-700/50 pt-4 text-xs text-left">
                          <div>
                            <span className="text-slate-400 text-[9px] uppercase tracking-widest font-bold block">Publisher Spec</span>
                            <strong className="text-white">{currentBook.publisher}</strong>
                          </div>
                          <div>
                            <span className="text-slate-400 text-[9px] uppercase tracking-widest font-bold block">Publication Year</span>
                            <strong className="text-white">{currentBook.publishYear}</strong>
                          </div>
                          <div>
                            <span className="text-slate-400 text-[9px] uppercase tracking-widest font-bold block">Archive Stack pool</span>
                            <strong className="text-white">{currentBook.totalCopies} units</strong>
                          </div>
                          <div>
                            <span className="text-slate-400 text-[9px] uppercase tracking-widest font-bold block">Available on shelf</span>
                            <strong className="text-emerald-400 font-extrabold">{currentBook.availableCopies} pieces</strong>
                          </div>
                        </div>

                      </div>

                      {/* Request submission module */}
                      <div className="mt-8 border-t border-slate-700/50 pt-6">
                        
                        {borrowRequestStatus ? (
                          <div className={`p-4 rounded-xl text-xs font-semibold ${
                            borrowRequestStatus.type === 'success' ? 'bg-[#10B981]/15 text-[#10B981] border border-[#10B981]/30' : 'bg-[#EF4444]/15 text-[#EF4444] border border-[#EF4444]/30'
                          }`}>
                            {borrowRequestStatus.msg}
                          </div>
                        ) : (
                          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-[#050816]/50 p-4 rounded-xl border border-[#6D5DF6]/10 text-left">
                            <div>
                              <strong className="text-xs text-white uppercase block">Request collection copy</strong>
                              <span className="text-[11px] text-slate-350 block mt-0.5">Submit to librarians queue. You receive live alert verification instantly.</span>
                            </div>

                            {totalOutstandingFine > 0 ? (
                              <span className="text-[#EF4444] text-xs font-bold uppercase tracking-wider bg-[#EF4444]/10 border border-[#EF4444]/20 px-4 py-2 rounded-lg">
                                Lock: Unpaid fine!
                              </span>
                            ) : hasActiveRequestAlready ? (
                              <button disabled className="px-5 py-2.5 bg-yellow-950/40 text-[#F59E0B] border border-[#F59E0B]/20 font-bold text-xs uppercase tracking-wider rounded-lg opacity-80">
                                Filing Under Review
                              </button>
                            ) : !isAvailableOnShelf ? (
                              <span className="px-5 py-2.5 bg-red-950/40 text-[#EF4444] border border-[#EF4444]/20 font-bold text-xs uppercase tracking-wider rounded-lg">
                                All Copies Reserved
                              </span>
                            ) : (
                              <button
                                onClick={() => handleRequestBorrow(currentBook.id)}
                                className="px-6 py-3 bg-gradient-to-r from-[#6D5DF6] to-[#7C4DFF] text-white font-extrabold text-xs uppercase tracking-widest rounded-xl hover:opacity-95 transition-all cursor-pointer shadow-lg shadow-[#6D5DF6]/20 active:scale-95 text-center w-full sm:w-auto"
                              >
                                Submit borrow petition
                              </button>
                            )}
                          </div>
                        )}

                      </div>

                    </div>
                  </div>

                  {/* Shelf logs copy tracking */}
                  <div className="bg-[#111936] border border-slate-700/50 rounded-2xl p-6 shadow-md text-left">
                    <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#6D5DF6] mb-4">Internal Shelf Circulation Units</h3>
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs text-left">
                        <thead>
                          <tr className="border-b border-slate-700/50 text-slate-400 font-extrabold uppercase tracking-widest text-[9px] pb-2">
                            <th className="pb-3">Copy Instance</th>
                            <th className="pb-3">Unique Barcode ID</th>
                            <th className="pb-3">Shelf Quality Index</th>
                            <th className="pb-3 text-right">Unit status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-705/30">
                          {bookCopies.map(cp => (
                            <tr key={cp.id} className="hover:bg-slate-700/10">
                              <td className="py-2.5 font-bold text-white">Copy unit #{cp.copyNumber}</td>
                              <td className="py-2.5 font-mono text-[#7C4DFF]">{cp.id}</td>
                              <td className="py-2.5 text-zinc-350 font-medium">
                                {cp.status === 'DAMAGED' ? (
                                  <span className="text-[#F59E0B] font-bold flex items-center gap-1"><AlertTriangle className="w-3.5 h-3.5" /> Maintenance Required</span>
                                ) : cp.status === 'LOST' ? (
                                  <span className="text-[#EF4444] font-bold flex items-center gap-1"><ShieldAlert className="w-3.5 h-3.5" /> Out of catalog bounds</span>
                                ) : (
                                  <span className="text-emerald-450 font-medium flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Excellent circulation condition</span>
                                )}
                              </td>
                              <td className="py-2.5 text-right">
                                <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold ${
                                  cp.status === 'AVAILABLE' ? 'bg-emerald-950/40 text-emerald-400' :
                                  cp.status === 'BORROWED' ? 'bg-blue-950/40 text-blue-400' :
                                  'bg-red-950/40 text-red-500'
                                }`}>
                                  {cp.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </motion.div>
              );
            })()}


            {/* ====================================================
                SUB VIEW: MY BORROWINGS (ACTIVE CIRCULATION)
                ==================================================== */}
            {activeSubPath === 'borrowings' && (
              <motion.div
                key="usr-borrowings"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-6 text-left"
              >
                <div className="bg-[#111936] border border-slate-700/50 rounded-2xl p-6 shadow-md text-left">
                  <h3 className="text-sm font-extrabold uppercase tracking-wider text-white mb-4">Active Checked Out Textbook Materials</h3>
                  
                  {activeHoldings.length === 0 ? (
                    <div className="py-16 text-center text-slate-400 text-xs border border-dashed border-slate-750 rounded-xl bg-[#050816]/30">
                      No materials currently checked out. Visit the search shelve catalog to locate books.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs text-left">
                        <thead>
                          <tr className="border-b border-slate-700/50 text-slate-405 font-bold uppercase tracking-widest text-[9.5px]">
                            <th className="pb-3">Volume Title</th>
                            <th className="pb-3">Unique Barcode ID</th>
                            <th className="pb-3">Issue Milstone Date</th>
                            <th className="pb-3">Return Due Deadline</th>
                            <th className="pb-3 text-right">Status State</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-700/30">
                          {activeHoldings.map(rec => {
                            const book = state.books.find(b => b.id === rec.bookId);
                            const isOverdue = rec.dueDate < new Date().toISOString().split('T')[0];
                            return (
                              <tr key={rec.id} className="hover:bg-slate-750/10">
                                <td className="py-4 flex items-center gap-3 min-w-[200px]">
                                  <img src={book?.coverUrl} className="w-8 h-11 object-cover rounded shadow" alt="" />
                                  <div className="text-left min-w-0">
                                    <strong className="text-xs text-slate-100 block truncate">{book?.title}</strong>
                                    <span className="text-[10px] text-slate-400 block truncate">by {book?.author}</span>
                                  </div>
                                </td>
                                
                                <td className="py-4 font-mono text-[#6D5DF6]">{rec.id} (Copy Code: {rec.copyId})</td>
                                <td className="py-4 font-medium text-slate-200">{rec.borrowDate}</td>
                                
                                <td className="py-4 font-mono">
                                  <strong className={`block ${isOverdue ? 'text-[#EF4444] font-black' : 'text-slate-250'}`}>{rec.dueDate}</strong>
                                  <span className="text-[9px] text-[#6D5DF6] block mt-0.5">overdue structures active</span>
                                </td>

                                <td className="py-4 text-right">
                                  <span className={`inline-flex px-2.5 py-1 rounded text-[10px] font-black uppercase tracking-wider ${
                                    isOverdue ? 'bg-[#EF4444]/15 text-[#EF4444] border border-[#EF4444]/35' : 'bg-blue-950/50 text-blue-400 border border-blue-900/40'
                                  }`}>
                                    {isOverdue ? 'LATE OVERDUE' : 'IN CIRCULATION'}
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Queue status for PENDING requests */}
                <div className="bg-[#111936] border border-slate-700/50 rounded-2xl p-6 shadow-md text-left">
                  <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#6D5DF6] mb-4">My Submitted Queue Borrow Petitions</h3>
                  
                  {myBorrowRequests.length === 0 ? (
                    <div className="py-12 text-center text-slate-400 text-xs bg-[#050816]/30 rounded-xl">
                      No active requests checked out or pending.
                    </div>
                  ) : (
                    <div className="space-y-3.5">
                      {myBorrowRequests.map(req => {
                        const book = state.books.find(b => b.id === req.bookId);
                        return (
                          <div key={req.id} className="flex items-center justify-between p-3 rounded-xl bg-[#050816]/50 border border-slate-800">
                            <div className="flex items-center gap-3">
                              <img src={book?.coverUrl} className="w-8 h-11 object-cover rounded" alt="" />
                              <div className="text-left">
                                <strong className="text-xs text-white block">{book?.title}</strong>
                                <span className="text-[10px] text-zinc-400 font-mono block">Request code ID: {req.id} • Date submitted: {req.requestDate}</span>
                              </div>
                            </div>

                            <span className={`px-2.5 py-1 rounded text-[10px] uppercase font-bold tracking-wider ${
                              req.status === 'PENDING' ? 'bg-yellow-950/40 text-[#F59E0B] border border-yellow-800/30' :
                              req.status === 'APPROVED' ? 'bg-emerald-950/40 text-[#10B981] border border-emerald-800/30' :
                              req.status === 'REJECTED' ? 'bg-red-950/40 text-[#EF4444] border border-red-800/30' :
                              'bg-zinc-950/40 text-slate-350'
                            }`}>
                              {req.status}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </motion.div>
            )}


            {/* ====================================================
                SUB VIEW: BORROW HISTORY (COMPLETED PETITIONS)
                ==================================================== */}
            {activeSubPath === 'history' && (
              <motion.div
                key="usr-history"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="bg-[#111936] border border-slate-700/50 rounded-2xl p-6 shadow-md text-left"
              >
                <div className="flex items-center justify-between border-b border-slate-700/50 pb-4 mb-4">
                  <h3 className="text-sm font-extrabold uppercase tracking-wider text-white">Historic Archive checkout logs</h3>
                  <span className="text-[10px] font-mono text-[#6D5DF6] uppercase">Formal auditing compliant ledger</span>
                </div>

                {myBorrowRecords.filter(r => r.status === 'RETURNED').length === 0 ? (
                  <div className="py-16 text-center text-slate-450 text-xs border border-dashed border-slate-800 rounded-xl bg-[#050816]/30">
                    No past transaction ledger found.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead>
                        <tr className="border-b border-slate-700/50 text-slate-400 font-extrabold uppercase tracking-widest text-[9px] pb-2">
                          <th className="pb-3">Checked Out Volume</th>
                          <th className="pb-3">Checkout Ledger ID</th>
                          <th className="pb-3">Issue Milestones</th>
                          <th className="pb-3 text-right">Circulation Auditing Notes</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-700/20">
                        {myBorrowRecords.filter(r => r.status === 'RETURNED').map(rec => {
                          const book = state.books.find(b => b.id === rec.bookId);
                          return (
                            <tr key={rec.id} className="hover:bg-slate-750/10">
                              <td className="py-3 flex items-center gap-3">
                                <img src={book?.coverUrl} className="w-7 h-10 object-cover rounded shadow" alt="" />
                                <div className="text-left">
                                  <strong className="text-xs text-slate-100 block">{book?.title}</strong>
                                  <span className="text-[10px] text-slate-350 block">by {book?.author}</span>
                                </div>
                              </td>
                              <td className="py-3 font-mono text-[#7C4DFF]">{rec.id} (Copy #{rec.copyId})</td>
                              <td className="py-3 font-medium text-slate-200">
                                <span>Issued: {rec.borrowDate}</span><br />
                                <span className="text-slate-450">Due Milstone: {rec.dueDate}</span>
                              </td>
                              <td className="py-3 text-right font-medium text-emerald-400">
                                <span className="bg-[#10B981]/15 text-[#10B981] px-2 py-0.5 rounded text-[10px] font-semibold border border-[#10B981]/25">Fully Audited Check In</span>
                                <span className="block text-[10px] text-slate-400 mt-1 italic">{rec.notes || 'Normal return'}</span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </motion.div>
            )}


            {/* ====================================================
                SUB VIEW: FAVORITES
                ==================================================== */}
            {activeSubPath === 'favorites' && (
              <motion.div
                key="usr-favorites"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-6 text-left"
              >
                <div className="bg-[#111936] border border-[#6D5DF6]/15 rounded-2xl p-6 shadow-md">
                  <h3 className="text-sm font-extrabold uppercase tracking-wider text-white mb-4">Bookmarked favorites</h3>
                  
                  {favorites.length === 0 ? (
                    <div className="py-16 text-center text-slate-450 text-xs border border-dashed border-slate-800 rounded-xl bg-[#050816]/30">
                      No bookmarks logged. Visit the catalog catalog to bookmark materials.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                      {favorites.map(favId => {
                        const book = state.books.find(b => b.id === favId);
                        if (!book) return null;
                        const isAvailable = book.availableCopies > 0;
                        return (
                          <div key={favId} className="bg-[#050816] border border-slate-700/50 rounded-xl overflow-hidden p-4 space-y-4 flex flex-col justify-between group hover:border-[#6D5DF6]/40 transition-all">
                            
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] uppercase font-mono font-bold text-slate-400 truncate">{book.category}</span>
                              <button onClick={() => toggleFavorite(book.id)} className="text-rose-500 hover:text-slate-400">
                                <Heart className="w-4.5 h-4.5 fill-rose-500 text-rose-500" />
                              </button>
                            </div>

                            <div className="text-left flex gap-3">
                              <img src={book.coverUrl} className="w-12 h-16 object-cover rounded" alt="" />
                              <div className="min-w-0">
                                <strong className="text-xs text-white truncate block">{book.title}</strong>
                                <span className="text-[10px] text-zinc-400 block truncate">by {book.author}</span>
                                <span className="text-[9px] font-mono text-zinc-500 block truncate">ISBN {book.isbn}</span>
                              </div>
                            </div>

                            <button
                              onClick={() => onNavigate(`#/user/book/${book.id}`)}
                              className="text-[10px] uppercase tracking-wider py-2 w-full text-center bg-[#111936] text-[#6D5DF6] hover:bg-[#6D5DF6]/10 border border-[#6D5DF6]/30 hover:border-[#6D5DF6] rounded-lg transition-all cursor-pointer font-bold"
                            >
                              Inspect specs
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </motion.div>
            )}


            {/* ====================================================
                SUB VIEW: USER FINES (DUES & SETTLING)
                ==================================================== */}
            {activeSubPath === 'fines' && (
              <motion.div
                key="usr-fines"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-6 text-left"
              >
                <div className="bg-[#111936] border border-slate-700/50 rounded-2xl p-6 shadow-md text-left">
                  <div className="flex justify-between items-center border-b border-slate-800 pb-4 mb-4">
                    <h3 className="text-sm font-extrabold uppercase tracking-wider text-white">Outstanding Liability desk</h3>
                    <span className="text-slate-350 font-bold font-mono">Gross unpaid: <strong className="text-[#EF4444] font-black">${totalOutstandingFine.toFixed(2)}</strong></span>
                  </div>

                  {state.fines.filter(f => f.userId === currentUser.id).length === 0 ? (
                    <div className="py-16 text-center text-slate-455 text-xs bg-[#050816]/30 border border-slate-800 rounded-xl">
                      No fines/liabilities registered with this profile.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs text-left">
                        <thead>
                          <tr className="border-b border-slate-700/50 text-slate-450 font-extrabold uppercase tracking-widest text-[9px] pb-2">
                            <th className="pb-3">Reference Fine Barcode ID</th>
                            <th className="pb-3">Liability description parameter</th>
                            <th className="pb-3">Issue Date</th>
                            <th className="pb-3">Liability charge</th>
                            <th className="pb-3 text-right">Audit verification</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-700/30">
                          {state.fines.filter(f => f.userId === currentUser.id).map(f => (
                            <tr key={f.id} className="hover:bg-slate-750/10">
                              <td className="py-3 font-mono text-[#6D5DF6] font-bold">fn-{f.id}</td>
                              <td className="py-3 text-slate-205 font-medium">{f.reason}</td>
                              <td className="py-3 text-slate-400 font-medium">{f.createdAt}</td>
                              <td className="py-3 font-mono font-bold text-slate-200">${f.amount.toFixed(2)}</td>
                              <td className="py-3 text-right">
                                {f.status === 'PAID' ? (
                                  <span className="bg-[#10B981]/15 text-[#10B981] border border-[#10B981]/25 px-2.5 py-0.5 rounded text-[10px] font-black uppercase tracking-wider">Settled & Closed</span>
                                ) : (
                                  <button
                                    onClick={() => setSelectedFineToPay(f)}
                                    className="px-3.5 py-1.5 bg-[#EF4444] text-white hover:bg-[#EF4444]/80 text-[10px] font-bold uppercase tracking-wider rounded-lg transition-all cursor-pointer shadow shadow-[#EF4444]/15"
                                  >
                                    Clear Liability
                                  </button>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Simulated Payment Modal */}
                {selectedFineToPay && (
                  <div className="fixed inset-0 bg-[#050816]/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
                    <div className="bg-[#111936] border border-[#6D5DF6]/30 shadow-2xl rounded-2xl w-full max-w-md overflow-hidden relative p-6 space-y-4 text-left">
                      
                      <div className="flex justify-between items-center border-b border-slate-700/50 pb-3">
                        <strong className="text-white text-xs uppercase tracking-wider font-extrabold">SECURE SETTLEMENT GATEWAY</strong>
                        <button onClick={() => setSelectedFineToPay(null)} className="text-slate-400 hover:text-white">
                          <X className="w-5 h-5" />
                        </button>
                      </div>

                      {paymentSuccessMsg ? (
                        <div className="py-8 text-center space-y-3">
                          <CheckCircle className="w-10 h-10 text-emerald-450 mx-auto animate-bounce text-emerald-400" />
                          <strong className="text-white text-sm block uppercase">{paymentSuccessMsg}</strong>
                          <span className="text-[10px] text-zinc-400 block leading-snug">The clearance receipt has been dispatched to administrative records. Ledger is now balanced.</span>
                        </div>
                      ) : (
                        <form onSubmit={submitFinePayment} className="space-y-4 text-xs">
                          <div>
                            <span className="text-slate-400 block uppercase tracking-widest text-[9px] font-bold">Outstanding Liability charge</span>
                            <strong className="text-xl font-bold text-white block mt-0.5">${selectedFineToPay.amount.toFixed(2)}</strong>
                            <p className="text-[9.5px] text-zinc-400 leading-snug mt-1 italic">Reference code Item: fn-{selectedFineToPay.id} • Description: {selectedFineToPay.reason}</p>
                          </div>

                          <div className="grid grid-cols-1 gap-3 pt-2">
                            <div>
                              <label className="block text-[10px] font-bold uppercase text-slate-300 mb-1.5">Card Holder Name</label>
                              <input
                                type="text"
                                required
                                className="w-full bg-[#050816] rounded-xl border border-slate-755 p-2.5 text-xs focus:outline-[#6D5DF6]"
                                placeholder="ALEX MERCER"
                                value={cardHolder}
                                onChange={(e) => setCardHolder(e.target.value.toUpperCase())}
                              />
                            </div>

                            <div>
                              <label className="block text-[10px] font-bold uppercase text-slate-300 mb-1.5">Credit/Debit Card Number</label>
                              <input
                                type="text"
                                required
                                className="w-full bg-[#050816] rounded-xl border border-slate-755 p-2.5 text-xs font-mono focus:outline-[#6D5DF6]"
                                placeholder="4000 1234 5678 9010"
                                value={cardNumber}
                                onChange={(e) => setCardNumber(e.target.value)}
                              />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                              <div>
                                <label className="block text-[10px] font-bold uppercase text-slate-300 mb-1.5">Expiration (MM/YY)</label>
                                <input
                                  type="text"
                                  required
                                  className="w-full bg-[#050816] rounded-xl border border-slate-755 p-2.5 text-xs font-mono focus:outline-[#6D5DF6]"
                                  placeholder="12/28"
                                  value={cardExpiry}
                                  onChange={(e) => setCardExpiry(e.target.value)}
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] font-bold uppercase text-slate-300 mb-1.5">Card CVV</label>
                                <input
                                  type="password"
                                  required
                                  className="w-full bg-[#050816] rounded-xl border border-slate-755 p-2.5 text-xs font-mono focus:outline-[#6D5DF6]"
                                  placeholder="•••"
                                  value={cardCvv}
                                  onChange={(e) => setCardCvv(e.target.value)}
                                />
                              </div>
                            </div>

                            <div>
                              <label className="block text-[10px] font-bold uppercase text-slate-300 mb-1.5">Administrative Statement Notes</label>
                              <input
                                type="text"
                                className="w-full bg-[#050816] rounded-xl border border-slate-755 p-2.5 text-xs focus:outline-[#6D5DF6]"
                                placeholder="Payment from Alex Mercer Dashboard"
                                value={paymentNotes}
                                onChange={(e) => setPaymentNotes(e.target.value)}
                              />
                            </div>
                          </div>

                          <div className="pt-2">
                            <button
                              type="submit"
                              disabled={isPayingNow}
                              className="w-full bg-gradient-to-r from-[#6D5DF6] to-[#7C4DFF] hover:opacity-95 text-white font-bold uppercase tracking-wider py-3 rounded-xl text-xs flex justify-center items-center gap-2 cursor-pointer transition-all"
                            >
                              {isPayingNow ? 'Processing payment...' : `Authorize Charge $${selectedFineToPay.amount.toFixed(2)}`}
                            </button>
                          </div>
                        </form>
                      )}

                    </div>
                  </div>
                )}
              </motion.div>
            )}


            {/* ====================================================
                SUB VIEW: NOTIFICATIONS list
                ==================================================== */}
            {activeSubPath === 'notifications' && (
              <motion.div
                key="usr-notifications"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="bg-[#111936] border border-slate-700/50 rounded-2xl p-6 shadow-md text-left space-y-4"
              >
                <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-2">
                  <h3 className="text-sm font-extrabold uppercase tracking-wider text-white">Verified Security Clearance Letters</h3>
                  <div className="flex gap-2">
                    <button
                      onClick={markNotificationsAsRead}
                      className="text-[10px] uppercase font-bold text-slate-300 hover:text-white transition-colors bg-[#050816] border border-slate-700 px-3.5 py-1.5 rounded-xl block cursor-pointer"
                    >
                      Acknowledge Read
                    </button>
                    <button
                      onClick={clearNotifications}
                      className="text-[10px] uppercase font-bold text-[#EF4444] hover:text-[#EF4444]/85 transition-colors bg-red-950/20 border border-red-900/35 px-3.5 py-1.5 rounded-xl block cursor-pointer"
                    >
                      Purge ledger logs
                    </button>
                  </div>
                </div>

                {myNotifications.length === 0 ? (
                  <div className="py-16 text-center text-slate-450 text-xs bg-[#050816]/20 border border-slate-800 rounded-xl">
                    No notifications or warnings found in this partition.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-700/30">
                    {myNotifications.map(n => (
                      <div key={n.id} className="py-4 flex gap-3.5 text-left items-start first:pt-0">
                        <div className="p-2 bg-[#6D5DF6]/10 rounded-xl border border-[#6D5DF6]/20 text-[#6D5DF6] shrink-0 mt-0.5">
                          <Bell className="w-4 h-4" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <strong className="text-xs text-white uppercase block font-bold">{n.title}</strong>
                            <span className="text-[10px] font-mono text-slate-450 shrink-0">{new Date(n.createdAt).toLocaleDateString()} {new Date(n.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                          </div>
                          <p className="text-[11.5px] text-zinc-350 mt-1 leading-relaxed">{n.message}</p>
                          <span className="inline-block mt-2 font-mono text-[9px] uppercase tracking-widest px-2 py-0.5 rounded text-white bg-[#050816]/70 border border-slate-800">Alert-ID: {n.id}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </motion.div>
            )}


            {/* ====================================================
                SUB VIEW: USER PROFILE
                ==================================================== */}
            {activeSubPath === 'profile' && (
              <motion.div
                key="usr-profile"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="max-w-2xl mx-auto space-y-6 text-left"
              >
                <div className="bg-[#111936] border border-slate-700/50 rounded-2xl overflow-hidden shadow-xl">
                  
                  {/* Decorative user banner background */}
                  <div className="h-32 bg-gradient-to-r from-[#6D5DF6] to-[#7C4DFF] relative overflow-hidden flex items-end p-6">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full blur-2xl"></div>
                    <div className="flex items-center gap-4 translate-y-12 z-10">
                      <div className="w-16 h-16 bg-[#111936] text-white flex items-center justify-center rounded-2xl border-2 border-white shadow-lg text-2xl font-black uppercase">
                        {(currentUser?.name || 'U').split(' ').map(n=>n[0]).join('')}
                      </div>
                    </div>
                  </div>

                  <div className="pt-16 p-8 space-y-6">
                    <div className="flex justify-between items-center text-left">
                      <div>
                        <h3 className="text-lg font-black text-white uppercase">{currentUser?.name}</h3>
                        <span className="text-xs text-slate-400 block italic leading-none mt-0.5">Physical card code: User Identity verified • Joined {currentUser?.joinedDate}</span>
                      </div>
                      {!isEditingProfile ? (
                        <button
                          onClick={() => setIsEditingProfile(true)}
                          className="px-4 py-2 bg-[#6D5DF6] hover:bg-[#6D5DF6]/80 text-white rounded-xl text-xs font-bold uppercase transition-all tracking-wider cursor-pointer"
                        >
                          Edit Profile
                        </button>
                      ) : (
                        <div className="flex gap-2">
                          <button
                            onClick={() => {
                              if (currentUser) {
                                updateUser(currentUser.id, {
                                  name: editName,
                                  phone: editPhone,
                                  address: editAddress
                                });
                              }
                              setIsEditingProfile(false);
                            }}
                            className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-xl text-xs font-bold uppercase transition-all tracking-wider cursor-pointer"
                          >
                            Save Changes
                          </button>
                          <button
                            onClick={() => setIsEditingProfile(false)}
                            className="px-4 py-2 bg-slate-850 hover:bg-slate-800 text-slate-300 border border-slate-700 rounded-xl text-xs font-bold uppercase transition-all tracking-wider cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      )}
                    </div>

                    {!isEditingProfile ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs text-left border-t border-slate-700/50 pt-6">
                        
                        <div className="space-y-1">
                          <span className="text-slate-400 block uppercase font-mono tracking-widest text-[9px]">Verified mail address</span>
                          <strong className="text-white font-mono text-sm block">{currentUser?.email}</strong>
                        </div>

                        <div className="space-y-1">
                          <span className="text-slate-400 block uppercase font-mono tracking-widest text-[9px]">Restricted secure role code</span>
                          <strong className="text-[#6D5DF6] uppercase font-bold text-sm block">{currentUser?.role} MEMBER</strong>
                        </div>

                        <div className="space-y-1">
                          <span className="text-slate-400 block uppercase font-mono tracking-widest text-[9px]">Direct line phone</span>
                          <strong className="text-white font-mono text-sm block">{currentUser?.phone}</strong>
                        </div>

                        <div className="space-y-1">
                          <span className="text-slate-400 block uppercase font-mono tracking-widest text-[9px]">Mailing shipping address</span>
                          <strong className="text-white text-sm block">{currentUser?.address}</strong>
                        </div>

                      </div>
                    ) : (
                      <div className="space-y-4 border-t border-slate-700/50 pt-6 text-xs text-left">
                        <div className="space-y-1">
                          <label className="text-slate-400 block uppercase font-mono tracking-widest text-[9px]">Full Name</label>
                          <input
                            type="text"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            className="w-full bg-[#050816] text-white border border-slate-700 rounded-xl px-4 py-2.5 outline-none focus:border-[#6D5DF6]"
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="space-y-1">
                            <label className="text-slate-400 block uppercase font-mono tracking-widest text-[9px]">Direct line phone</label>
                            <input
                              type="text"
                              value={editPhone}
                              onChange={(e) => setEditPhone(e.target.value)}
                              className="w-full bg-[#050816] text-white border border-slate-700 rounded-xl px-4 py-2.5 outline-none focus:border-[#6D5DF6]"
                            />
                          </div>
                          
                          <div className="space-y-1">
                            <label className="text-slate-400 block uppercase font-mono tracking-widest text-[9px]">Email (Secure ID - Read-Only)</label>
                            <input
                              type="text"
                              value={currentUser?.email}
                              disabled
                              className="w-full bg-[#050816]/50 text-slate-400 border border-[#111936] rounded-xl px-4 py-2.5 outline-none cursor-not-allowed"
                            />
                          </div>
                        </div>

                        <div className="space-y-1">
                          <label className="text-slate-400 block uppercase font-mono tracking-widest text-[9px]">Mailing shipping address</label>
                          <textarea
                            value={editAddress}
                            onChange={(e) => setEditAddress(e.target.value)}
                            rows={3}
                            className="w-full bg-[#050816] text-white border border-slate-700 rounded-xl px-4 py-2.5 outline-none focus:border-[#6D5DF6] resize-none"
                          />
                        </div>
                      </div>
                    )}

                    <div className="bg-[#050816]/70 border border-[#6D5DF6]/20 p-4 rounded-xl text-left space-y-1 pt-3.5">
                      <span className="text-[10px] text-[#6D5DF6] tracking-widest font-bold uppercase block">COMPLIANCE CERTIFICATE</span>
                      <p className="text-xs text-slate-350 leading-snug">This identity holds certified system privileges. All checkouts are audited automatically at the chief librarian office counter relative to established return schedules.</p>
                    </div>

                  </div>
                </div>
              </motion.div>
            )}

          </AnimatePresence>
        </div>

        {/* Small footer inside layout */}
        <footer className="h-10 border-t border-slate-805 bg-[#111936] text-[9.5px] text-zinc-500 flex items-center justify-center shrink-0">
          Smart Library Gateway Operating System • verified compliance protocols active
        </footer>

      </div>

    </div>
  );
};
