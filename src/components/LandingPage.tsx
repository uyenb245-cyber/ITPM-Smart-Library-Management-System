/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from 'react';
import { useDatabase } from '../context/DatabaseContext';
import { 
  BookOpen, Search, ArrowRight, ShieldCheck, History, 
  Coins, Compass, GraduationCap, MapPin, Phone, Mail, Clock, Check, Star,
  MessageSquare, User, Filter, ArrowLeft, Send, Sparkles, CheckCircle, Eye, AlertCircle, Bookmark, BarChart3, BellRing, Heart, Award, ArrowUpRight, Shield
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import libraryRedAisle from '../assets/images/library_red_aisle_1781502427164.jpg';

interface LandingPageProps {
  onNavigate: (hashPath: string) => void;
  activeSubPath: string; // 'home' | 'catalog' | 'about' | 'contact' | 'book-detail'
  selectedBookId?: string;
}

const AnimatedCounter: React.FC<{ value: number; suffix?: string }> = ({ value, suffix = '' }) => {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let start = 0;
    const end = value;
    if (start === end) {
      setCount(end);
      return;
    }

    const duration = 1200; // ms
    const increment = Math.max(Math.ceil(end / 30), 1);
    const stepTime = Math.max(Math.floor(duration / (end / increment)), 20);

    const timer = setInterval(() => {
      start += increment;
      if (start >= end) {
        setCount(end);
        clearInterval(timer);
      } else {
        setCount(start);
      }
    }, stepTime);

    return () => clearInterval(timer);
  }, [value]);

  return <span>{count}{suffix}</span>;
};

export const LandingPage: React.FC<LandingPageProps> = ({ onNavigate, activeSubPath, selectedBookId }) => {
  const { state, currentUser, login } = useDatabase();

  const handleQuickLogin = (email: string) => {
    const success = login(email);
    if (success) {
      const dbUser = state.users.find(u => u.email === email);
      if (dbUser) {
        if (dbUser.role === 'ADMIN') onNavigate('#/admin/dashboard');
        else if (dbUser.role === 'LIBRARIAN') onNavigate('#/librarian/dashboard');
        else onNavigate('#/user/dashboard');
      }
    }
  };

  // Active user's name first letters helper
  const userInitials = useMemo(() => {
    if (!currentUser) return '';
    return currentUser.name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase();
  }, [currentUser]);

  // Statistics Summary (Synced dynamically from state)
  const statistics = useMemo(() => {
    const totalCopies = state.books.reduce((acc, b) => acc + b.totalCopies, 0);
    const availableCopies = state.books.reduce((acc, b) => acc + b.availableCopies, 0);
    const activeMembersCount = state.users.filter(u => u.role === 'USER').length;
    const borrowCount = state.borrowRecords.length;

    return {
      totalCopies,
      availableCopies,
      activeMembersCount,
      borrowCount
    };
  }, [state]);

  const popularBooks = useMemo(() => {
    return state.books.slice(0, 4);
  }, [state.books]);

  // Catalog State Variables
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('ALL');
  const [sortBy, setSortBy] = useState<'title' | 'newest'>('title');

  // Contact Page State Variables
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactSubject, setContactSubject] = useState('');
  const [contactMsg, setContactMsg] = useState('');
  const [contactSent, setContactSent] = useState(false);

  // Filter Categories
  const categories = useMemo(() => {
    const cats = new Set(state.books.map(b => b.category));
    return ['ALL', ...Array.from(cats)];
  }, [state.books]);

  // Filtered Books Catalog for Public Search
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

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactName || !contactEmail || !contactMsg) return;
    setContactSent(true);
    setTimeout(() => {
      setContactName('');
      setContactEmail('');
      setContactSubject('');
      setContactMsg('');
      setContactSent(false);
    }, 4500);
  };

  // Scroll to features helper
  const scrollToFeatures = () => {
    if (activeSubPath !== 'home') {
      onNavigate('#/');
      setTimeout(() => {
        const element = document.getElementById('features-section');
        if (element) element.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    } else {
      const element = document.getElementById('features-section');
      if (element) element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div id="landing-page-root" className="min-h-screen bg-[#050816] text-[#F5F2ED] font-sans flex flex-col justify-between selection:bg-[#6D5DF6] selection:text-white antialiased relative">
      
      {/* Editorial Navigation Header */}
      <header className="border-b border-[#6D5DF6]/15 bg-[#111936]/85 backdrop-blur-md sticky top-0 z-40 transition-all">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => onNavigate('#/')}>
            <div className="w-10 h-10 bg-gradient-to-tr from-[#6D5DF6] to-[#7C4DFF] rounded-xl flex items-center justify-center shadow-lg shadow-[#6D5DF6]/20">
              <BookOpen className="w-5.5 h-5.5 text-white" />
            </div>
            <div className="text-left">
              <span className="font-extrabold text-sm uppercase tracking-wider block text-white">Smart Library</span>
              <span className="text-[10px] text-[#8B5CF6] font-bold tracking-widest uppercase block">
                Platform Suite <span className="font-light italic opacity-60">v3.0</span>
              </span>
            </div>
          </div>

          {/* SaaS Navigation items */}
          <div className="hidden md:flex items-center gap-8">
            <button
              id="landing-nav-home"
              onClick={() => onNavigate('#/')}
              className={`text-xs uppercase tracking-wider font-extrabold cursor-pointer transition-all ${
                activeSubPath === 'home' ? 'text-[#6D5DF6] border-b-2 border-[#6D5DF6] pb-1' : 'text-slate-300 hover:text-white'
              }`}
            >
              Home
            </button>
            <button
              id="landing-nav-features"
              onClick={scrollToFeatures}
              className="text-xs uppercase tracking-wider font-extrabold text-slate-300 hover:text-white cursor-pointer transition-all"
            >
              Features
            </button>
            <button
              id="landing-nav-catalog"
              onClick={() => onNavigate('#/catalog')}
              className={`text-xs uppercase tracking-wider font-extrabold cursor-pointer transition-all ${
                activeSubPath === 'catalog' ? 'text-[#6D5DF6] border-b-2 border-[#6D5DF6] pb-1' : 'text-slate-300 hover:text-white'
              }`}
            >
              Books
            </button>
            <button
              id="landing-nav-about"
              onClick={() => onNavigate('#/about')}
              className={`text-xs uppercase tracking-wider font-extrabold cursor-pointer transition-all ${
                activeSubPath === 'about' ? 'text-[#6D5DF6] border-b-2 border-[#6D5DF6] pb-1' : 'text-slate-300 hover:text-white'
              }`}
            >
              About
            </button>
          </div>

          <div className="flex items-center gap-4">
            {currentUser ? (
              <button
                onClick={() => {
                  if (currentUser.role === 'ADMIN') onNavigate('#/admin/dashboard');
                  else if (currentUser.role === 'LIBRARIAN') onNavigate('#/librarian/dashboard');
                  else onNavigate('#/user/dashboard');
                }}
                className="text-xs uppercase tracking-wider font-extrabold px-5 py-2.5 bg-gradient-to-r from-[#6D5DF6] to-[#8B5CF6] text-white rounded-xl hover:opacity-90 transition-all cursor-pointer flex items-center gap-2 shadow-md shadow-[#6D5DF6]/20"
              >
                <div className="w-5 h-5 rounded-lg bg-white/20 text-white font-mono text-[10px] flex items-center justify-center">
                  {userInitials}
                </div>
                Portal Dashboard
              </button>
            ) : (
              <div className="flex items-center gap-3">
                <button
                  id="landing-btn-login-link"
                  onClick={() => onNavigate('#/login')}
                  className="text-xs uppercase tracking-widest font-extrabold text-slate-300 hover:text-white transition-all cursor-pointer px-3 py-2"
                >
                  Login
                </button>
                <button
                  id="landing-btn-register"
                  onClick={() => onNavigate('#/register')}
                  className="text-xs uppercase tracking-wider font-extrabold px-5 py-2.5 bg-gradient-to-r from-[#6D5DF6] to-[#8B5CF6] hover:from-[#8B5CF6] hover:to-[#A855F7] text-white rounded-xl transition-all cursor-pointer shadow-lg shadow-[#6D5DF6]/25 hover:scale-[1.02] hover:shadow-[#6D5DF6]/45"
                >
                  Register
                </button>
              </div>
            )}
          </div>

        </div>
      </header>

      {/* Dynamic Content Switching Content Body */}
      <main className="flex-grow z-10">
        <AnimatePresence mode="wait">
          
          {/* ====================================================
              SUBVIEW: HOME (LANDING EXPERIENCE)
              ==================================================== */}
          {activeSubPath === 'home' && (
            <motion.div
              key="home-subview"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="w-full text-left"
            >
              {/* Hero Section */}
              <section className="relative overflow-hidden py-24 lg:py-32 border-b border-[#6D5DF6]/10 bg-gradient-to-b from-[#050816] via-[#090d23] to-[#050816]">
                {/* Cybernetic glowing mesh backdrops */}
                <div className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full bg-[#6D5DF6]/8 blur-[130px] pointer-events-none"></div>
                <div className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] rounded-full bg-[#A855F7]/8 blur-[150px] pointer-events-none"></div>

                <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
                  
                  {/* Left Column Text */}
                  <div className="lg:col-span-6 space-y-8 z-10 text-left">
                    <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#6D5DF6]/10 border border-[#6D5DF6]/25 text-[#8B5CF6] rounded-full text-[10px] font-bold uppercase tracking-widest">
                      <Sparkles className="w-3.5 h-3.5 text-[#A855F7] animate-pulse" /> Unified Circulation Intelligence
                    </div>
                    
                    <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold leading-tight text-white uppercase tracking-tight">
                      Smart Library<br/>
                      <span className="bg-gradient-to-r from-[#6D5DF6] via-[#8B5CF6] to-[#A855F7] bg-clip-text text-transparent">Management System</span>
                    </h1>

                    <p className="text-sm text-slate-300 max-w-lg leading-relaxed font-sans">
                      Discover, borrow, manage and track books through a modern digital library platform. Fully analytical, responsive, and secure.
                    </p>

                    <div className="flex flex-col sm:flex-row gap-4 pt-2">
                      <button
                        id="hero-get-started-cta"
                        onClick={() => onNavigate('#/register')}
                        className="inline-flex items-center justify-center gap-2 px-8 py-4 bg-gradient-to-r from-[#6D5DF6] to-[#8B5CF6] hover:from-[#8B5CF6] hover:to-[#A855F7] text-white font-extrabold text-xs uppercase tracking-wider rounded-xl hover:opacity-95 transition-all cursor-pointer shadow-xl shadow-[#6D5DF6]/25 hover:translate-y-[-2px]"
                      >
                        Get Started <ArrowRight className="w-4 h-4 text-white" />
                      </button>
                      <button
                        id="hero-browse-catalog-cta"
                        onClick={() => onNavigate('#/catalog')}
                        className="inline-flex items-center justify-center gap-2 px-8 py-4 bg-[#111936] border border-[#6D5DF6]/25 hover:border-[#6D5DF6] text-white font-extrabold text-xs uppercase tracking-wider rounded-xl hover:bg-[#111936]/80 transition-all cursor-pointer"
                      >
                        Browse Books
                      </button>
                    </div>

                    {/* Integrated Quick-Login Selector widgets */}
                    <div className="p-5 bg-[#111936]/80 rounded-2xl border border-[#6D5DF6]/35 relative overflow-hidden shadow-xl max-w-lg">
                      <div className="absolute top-0 right-0 w-32 h-32 bg-[#8B5CF6]/5 rounded-full blur-2xl pointer-events-none"></div>
                      <div className="flex items-center gap-1.5 text-[11px] font-black uppercase text-white tracking-widest mb-2.5">
                        <ShieldCheck className="w-4 h-4 text-[#8B5CF6] animate-bounce" />
                        Quick Identity Switcher (Explore 3 Roles)
                      </div>
                      <p className="text-[11px] text-slate-300 leading-relaxed font-sans mb-3.5">
                        Instantly access any verified sample identity by clicking a profile badge below to enter their specific workspace dashboard:
                      </p>
                      
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 py-0.5">
                        {/* Admin button */}
                        <button
                          onClick={() => handleQuickLogin('admin@library.com')}
                          className="flex items-center justify-center gap-1.5 px-3 py-2.5 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 text-[10.5px] font-black uppercase tracking-wider rounded-xl transition-all cursor-pointer hover:scale-[1.03] active:scale-95 text-center shadow-sm"
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
                          Admin Portal
                        </button>

                        {/* Librarian button */}
                        <button
                          onClick={() => handleQuickLogin('librarian@library.com')}
                          className="flex items-center justify-center gap-1.5 px-3 py-2.5 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-300 text-[10.5px] font-black uppercase tracking-wider rounded-xl transition-all cursor-pointer hover:scale-[1.03] active:scale-95 text-center shadow-sm"
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping"></span>
                          Librarian
                        </button>

                        {/* Reader button */}
                        <button
                          onClick={() => handleQuickLogin('birtko5@gmail.com')}
                          className="flex items-center justify-center gap-1.5 px-3 py-2.5 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-[10.5px] font-black uppercase tracking-wider rounded-xl transition-all cursor-pointer hover:scale-[1.03] active:scale-95 text-center shadow-sm"
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-450"></span>
                          Reader/Student
                        </button>
                      </div>
                    </div>

                    {/* Integrated mini trust indicator */}
                    <div className="pt-6 flex flex-wrap items-center gap-6 text-slate-400 border-t border-slate-800/60 max-w-md">
                      <div className="flex items-center gap-1.5 text-xs text-slate-350">
                        <CheckCircle className="w-4 h-4 text-emerald-400" /> Real-time approvals
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-slate-350">
                        <Coins className="w-4 h-4 text-amber-400" /> automated overdues
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-slate-350 flex-1 justify-end font-mono text-[10px]">
                        Active SLA: 99.98%
                      </div>
                    </div>
                  </div>

                  {/* Right Column: Premium Interactive Mockup representing modern workspace */}
                  <div className="lg:col-span-6 relative z-10 w-full space-y-6">
                    {/* Vivid branding illustration photo */}
                    <motion.div
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.5 }}
                      className="h-44 rounded-2xl overflow-hidden relative border border-[#6D5DF6]/20 shadow-xl group"
                    >
                      <div className="absolute inset-0 bg-gradient-to-t from-[#050816] via-[#050816]/30 to-transparent z-10"></div>
                      <img 
                        src={libraryRedAisle} 
                        alt="Symmetrical Smart Library Red Aisle" 
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" 
                      />
                      <div className="absolute bottom-4 left-4 z-20 text-left">
                        <span className="text-[9px] uppercase tracking-widest font-extrabold bg-[#6D5DF6] text-white px-2.5 py-1 rounded-md block w-max mb-1.5">
                          E-LEARNING DIGITAL HUB
                        </span>
                        <h3 className="text-sm font-extrabold text-white uppercase tracking-tight">unified digital knowledge repository</h3>
                      </div>
                    </motion.div>

                    <motion.div 
                      initial={{ y: 20, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      transition={{ delay: 0.1, duration: 0.5 }}
                      className="bg-[#111936] rounded-2xl border border-[#6D5DF6]/25 shadow-2xl p-6 relative overflow-hidden"
                    >
                      <div className="absolute top-0 right-0 w-44 h-44 bg-[#6D5DF6]/8 rounded-full blur-[80px]"></div>
                      
                      {/* Interactive mock navigation bar */}
                      <div className="flex justify-between items-center border-b border-slate-700/50 pb-4 mb-5">
                        <div className="flex gap-1.5">
                          <span className="w-2.5 h-2.5 bg-red-500 rounded-full"></span>
                          <span className="w-2.5 h-2.5 bg-yellow-500 rounded-full"></span>
                          <span className="w-2.5 h-2.5 bg-green-500 rounded-full"></span>
                        </div>
                        <span className="text-[10px] font-mono tracking-widest text-[#8B5CF6] bg-[#8B5CF6]/10 px-3 py-1 rounded-full font-bold uppercase">
                          LibraryOS Gateway Interface
                        </span>
                      </div>

                      {/* Mockup metric banner */}
                      <div className="grid grid-cols-3 gap-4 mb-5 text-left">
                        <div className="bg-[#050816]/75 p-3 rounded-xl border border-slate-800">
                          <span className="text-[9px] uppercase font-bold text-slate-400 tracking-wider">Circulation</span>
                          <span className="text-sm font-bold text-[#6D5DF6] block mt-0.5">{statistics.totalCopies} units</span>
                        </div>
                        <div className="bg-[#050816]/75 p-3 rounded-xl border border-slate-800">
                          <span className="text-[9px] uppercase font-bold text-slate-400 tracking-wider">Active Users</span>
                          <span className="text-sm font-bold text-slate-200 block mt-0.5">{statistics.activeMembersCount} readers</span>
                        </div>
                        <div className="bg-[#050816]/75 p-3 rounded-xl border border-slate-800">
                          <span className="text-[9px] uppercase font-bold text-slate-400 tracking-wider">Fine Ratio</span>
                          <span className="text-sm font-bold text-rose-450 block mt-0.5 text-rose-450 text-rose-450">0.05% Settle</span>
                        </div>
                      </div>

                      {/* Live Shelf Index previews in hero */}
                      <div className="space-y-3">
                        <div className="text-[10px] text-slate-450 font-bold uppercase tracking-wider mb-2 text-left">Trending Library Catalog</div>
                        {popularBooks.map((bk, idx) => (
                          <div 
                            key={bk.id}
                            onClick={() => onNavigate(`#/book/${bk.id}`)}
                            className="flex items-center gap-3.5 p-2.5 rounded-xl bg-[#050816]/80 border border-[#6D5DF6]/10 hover:border-[#6D5DF6]/40 cursor-pointer transition-all hover:translate-x-1"
                          >
                            <div className="w-8 h-11 bg-slate-900 rounded overflow-hidden flex-shrink-0">
                              <img src={bk.coverUrl} className="w-full h-full object-cover" alt="Cover" />
                            </div>
                            <div className="flex-1 text-left min-w-0">
                              <span className="text-[8.5px] uppercase tracking-wider text-[#8B5CF6] font-bold">{bk.category}</span>
                              <h4 className="text-xs font-bold text-white truncate">{bk.title}</h4>
                              <p className="text-[10px] text-slate-400 truncate">by {bk.author}</p>
                            </div>
                            <div className="text-right flex-shrink-0 flex items-center gap-2">
                              <span className="text-[9.5px] font-bold text-emerald-400 bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-800/25">
                                {bk.availableCopies} left
                              </span>
                              <ArrowRight className="w-3.5 h-3.5 text-slate-500" />
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Floating glowing security tag */}
                      <div className="absolute bottom-4 left-4 bg-slate-900/90 border border-[#6D5DF6]/30 px-3.5 py-1.5 rounded-xl flex items-center gap-2 backdrop-blur-md shadow-lg">
                        <Shield className="w-4 h-4 text-[#8B5CF6]" />
                        <span className="text-[9px] uppercase tracking-wider text-white font-extrabold font-mono">STAFF ENCRYPTED SSL</span>
                      </div>

                    </motion.div>
                  </div>

                </div>
              </section>

              {/* Statistics Section (Dynamic Live Counters) */}
              <section className="bg-[#111936]/40 border-b border-[#6D5DF6]/10 py-16 text-center">
                <div className="max-w-7xl mx-auto px-6">
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
                    <div className="space-y-2 border-r border-[#6D5DF6]/10 last:border-0">
                      <span className="block text-4xl font-extrabold text-[#6D5DF6]">
                        <AnimatedCounter value={statistics.totalCopies} />
                      </span>
                      <span className="block text-[11px] font-bold text-slate-400 uppercase tracking-widest">Total Indexed Copies</span>
                    </div>
                    <div className="space-y-2 border-r border-[#6D5DF6]/10 last:border-0">
                      <span className="block text-4xl font-extrabold text-white">
                        <AnimatedCounter value={statistics.availableCopies} />
                      </span>
                      <span className="block text-[11px] font-bold text-slate-400 uppercase tracking-widest">Available Books</span>
                    </div>
                    <div className="space-y-2 border-r border-[#6D5DF6]/10 last:border-0">
                      <span className="block text-4xl font-extrabold text-[#8B5CF6]">
                        <AnimatedCounter value={statistics.activeMembersCount} />
                      </span>
                      <span className="block text-[11px] font-bold text-slate-400 uppercase tracking-widest">Active Borrowers</span>
                    </div>
                    <div className="space-y-2 last:border-0">
                      <span className="block text-4xl font-extrabold text-white">
                        <AnimatedCounter value={statistics.borrowCount} />
                      </span>
                      <span className="block text-[11px] font-bold text-slate-400 uppercase tracking-widest">Circulated Ledgers</span>
                    </div>
                  </div>
                </div>
              </section>

              {/* Features Grid Overview */}
              <section id="features-section" className="py-20 lg:py-28 border-b border-[#6D5DF6]/10 text-left bg-[#050816]">
                <div className="max-w-7xl mx-auto px-6 space-y-12">
                  
                  <div className="text-center space-y-3">
                    <span className="text-xs uppercase tracking-widest font-extrabold text-[#6D5DF6]">EXCELLENCE ASSURED</span>
                    <h2 className="text-3xl font-extrabold text-white uppercase tracking-tight">
                      Platform Engineering Parameters
                    </h2>
                    <p className="text-xs text-slate-400 max-w-xl mx-auto leading-relaxed">
                      Every feature is modeled to reflect real-world academic workflows, ensuring continuous catalog access, transparent fines, and detailed staff analytics.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    
                    {/* Feature Card 1: Books Search */}
                    <motion.div 
                      whileHover={{ y: -6, borderColor: 'rgba(109, 93, 246, 0.45)' }}
                      initial={{ opacity: 0, y: 15 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.3 }}
                      className="bg-[#111936] p-7 rounded-2xl border border-slate-800 transition-colors text-left space-y-4"
                    >
                      <div className="w-12 h-12 bg-[#6D5DF6]/10 rounded-xl flex items-center justify-center text-[#6D5DF6]">
                        <Search className="w-6 h-6" />
                      </div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-white">Full Book Search & Filters</h4>
                      <p className="text-xs text-slate-300 leading-relaxed font-sans">
                        Filter by genre classification, category shelves, and publication milestones instantly. Complete status index with real-time indicators.
                      </p>
                    </motion.div>

                    {/* Feature Card 2: Request clearances */}
                    <motion.div 
                      whileHover={{ y: -6, borderColor: 'rgba(139, 92, 246, 0.45)' }}
                      initial={{ opacity: 0, y: 15 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.3, delay: 0.1 }}
                      className="bg-[#111936] p-7 rounded-2xl border border-slate-800 transition-colors text-left space-y-4"
                    >
                      <div className="w-12 h-12 bg-[#8B5CF6]/10 rounded-xl flex items-center justify-center text-[#8B5CF6]">
                        <Compass className="w-6 h-6" />
                      </div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-white">Online Digital Borrowing</h4>
                      <p className="text-xs text-slate-300 leading-relaxed font-sans">
                        File direct reservation requests. Librarians approve, assign a physical copy ID, and notify readers immediately for quick desk pickup.
                      </p>
                    </motion.div>

                    {/* Feature Card 3: Ledger tracking */}
                    <motion.div 
                      whileHover={{ y: -6, borderColor: 'rgba(168, 85, 247, 0.45)' }}
                      initial={{ opacity: 0, y: 15 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.3, delay: 0.2 }}
                      className="bg-[#111936] p-7 rounded-2xl border border-slate-800 transition-colors text-left space-y-4"
                    >
                      <div className="w-12 h-12 bg-[#A855F7]/10 rounded-xl flex items-center justify-center text-[#A855F7]">
                        <History className="w-6 h-6" />
                      </div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-white">Chronological History logs</h4>
                      <p className="text-xs text-slate-300 leading-relaxed font-sans">
                        Browse active checkout materials, track precise return deadlines, and view logs of prior transactions inside the user portal.
                      </p>
                    </motion.div>

                    {/* Feature Card 4: Automated overdues */}
                    <motion.div 
                      whileHover={{ y: -6, borderColor: 'rgba(109, 93, 246, 0.45)' }}
                      initial={{ opacity: 0, y: 15 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.3 }}
                      className="bg-[#111936] p-7 rounded-2xl border border-slate-800 transition-colors text-left space-y-4"
                    >
                      <div className="w-12 h-12 bg-[#6D5DF6]/10 rounded-xl flex items-center justify-center text-[#6D5DF6]">
                        <Coins className="w-6 h-6" />
                      </div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-white">Automated Fine Management</h4>
                      <p className="text-xs text-slate-300 leading-relaxed font-sans">
                        The system evaluates return parameters, computes delay fine weights, and processes secure settlement checkouts directly.
                      </p>
                    </motion.div>

                    {/* Feature Card 5: Reading statistics */}
                    <motion.div 
                      whileHover={{ y: -6, borderColor: 'rgba(139, 92, 246, 0.45)' }}
                      initial={{ opacity: 0, y: 15 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.3, delay: 0.1 }}
                      className="bg-[#111936] p-7 rounded-2xl border border-slate-800 transition-colors text-left space-y-4"
                    >
                      <div className="w-12 h-12 bg-[#8B5CF6]/10 rounded-xl flex items-center justify-center text-[#8B5CF6]">
                        <BarChart3 className="w-6 h-6" />
                      </div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-white">Analytical dashboards</h4>
                      <p className="text-xs text-slate-300 leading-relaxed font-sans">
                        Comprehensive circulation summaries, top volumes, active borrowers ratios, and category allocation maps.
                      </p>
                    </motion.div>

                    {/* Feature Card 6: Staff operational panels */}
                    <motion.div 
                      whileHover={{ y: -6, borderColor: 'rgba(168, 85, 247, 0.45)' }}
                      initial={{ opacity: 0, y: 15 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.3, delay: 0.2 }}
                      className="bg-[#111936] p-7 rounded-2xl border border-slate-800 transition-colors text-left space-y-4"
                    >
                      <div className="w-12 h-12 bg-[#A855F7]/10 rounded-xl flex items-center justify-center text-[#A855F7]">
                        <ShieldCheck className="w-6 h-6" />
                      </div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-white">Dual-Portal Management</h4>
                      <p className="text-xs text-slate-300 leading-relaxed font-sans">
                        Separated dashboards tailored exclusively for Reader Members, Librarians, and Administrators under a singular design aesthetic.
                      </p>
                    </motion.div>

                  </div>

                </div>
              </section>

              {/* How It Works Section */}
              <section className="bg-[#111936]/10 py-20 lg:py-28 border-b border-[#6D5DF6]/10 text-left">
                <div className="max-w-7xl mx-auto px-6 space-y-12">
                  
                  <div className="text-center space-y-3">
                    <span className="text-xs uppercase tracking-widest font-extrabold text-[#6D5DF6]">TRANSPARENT LIFE CYCLE</span>
                    <h2 className="text-3xl font-bold text-white uppercase tracking-tight">
                      How The System Works
                    </h2>
                    <p className="text-xs text-slate-400 max-w-xl mx-auto font-sans leading-relaxed">
                      Our system links the entire booking lifecycle: from digital verification to front-counter physical collect.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
                    
                    {/* Step 1 */}
                    <motion.div 
                      whileHover={{ y: -5, borderColor: '#6D5DF6' }}
                      initial={{ opacity: 0, scale: 0.95 }}
                      whileInView={{ opacity: 1, scale: 1 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.3 }}
                      className="bg-[#111936] p-6 rounded-2xl border border-slate-700/50 space-y-3 relative transition-all"
                    >
                      <div className="text-4xl font-black text-[#6D5DF6]/30 font-mono">01</div>
                      <h4 className="text-xs uppercase tracking-wider font-extrabold text-white">Register Account</h4>
                      <p className="text-xs text-slate-300 leading-relaxed font-sans">
                        Sign up instantly as a reader member. Restore database properties smoothly dynamically with zero-fuss credentials.
                      </p>
                    </motion.div>

                    {/* Step 2 */}
                    <motion.div 
                      whileHover={{ y: -5, borderColor: '#8B5CF6' }}
                      initial={{ opacity: 0, scale: 0.95 }}
                      whileInView={{ opacity: 1, scale: 1 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.3, delay: 0.1 }}
                      className="bg-[#111936] p-6 rounded-2xl border border-slate-700/50 space-y-3 relative transition-all"
                    >
                      <div className="text-4xl font-black text-[#6D5DF6]/30 font-mono">02</div>
                      <h4 className="text-xs uppercase tracking-wider font-extrabold text-white">Search Books</h4>
                      <p className="text-xs text-slate-300 leading-relaxed font-sans">
                        Browse our exhaustive catalog filtered elegantly by status classification, stock levels, and publication year.
                      </p>
                    </motion.div>

                    {/* Step 3 */}
                    <motion.div 
                      whileHover={{ y: -5, borderColor: '#A855F7' }}
                      initial={{ opacity: 0, scale: 0.95 }}
                      whileInView={{ opacity: 1, scale: 1 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.3, delay: 0.15 }}
                      className="bg-[#111936] p-6 rounded-2xl border border-slate-700/50 space-y-3 relative transition-all"
                    >
                      <div className="text-4xl font-black text-[#6D5DF6]/30 font-mono">03</div>
                      <h4 className="text-xs uppercase tracking-wider font-extrabold text-white">Request Borrow</h4>
                      <p className="text-xs text-slate-300 leading-relaxed font-sans">
                        Submit borrow requests. Staff will evaluate, assign specific copy numbers, and issue immediate pickup clearances.
                      </p>
                    </motion.div>

                    {/* Step 4 */}
                    <motion.div 
                      whileHover={{ y: -5, borderColor: '#6D5DF6' }}
                      initial={{ opacity: 0, scale: 0.95 }}
                      whileInView={{ opacity: 1, scale: 1 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.3, delay: 0.2 }}
                      className="bg-[#111936] p-6 rounded-2xl border border-slate-700/50 space-y-3 relative transition-all"
                    >
                      <div className="text-4xl font-black text-[#6D5DF6]/30 font-mono">04</div>
                      <h4 className="text-xs uppercase tracking-wider font-extrabold text-white">Collect & Return</h4>
                      <p className="text-xs text-slate-300 leading-relaxed font-sans">
                        Retrieve the book from the checkout desk. Return them in robust serviceable condition before the due milestone ends.
                      </p>
                    </motion.div>

                  </div>

                </div>
              </section>

              {/* Testimonials */}
              <section className="bg-[#050816] py-20 lg:py-28 border-b border-[#6D5DF6]/10 text-left">
                <div className="max-w-7xl mx-auto px-6 space-y-12">
                  
                  <div className="text-center space-y-3">
                    <span className="text-xs uppercase tracking-widest font-extrabold text-[#6D5DF6]">TESTIMONIALS</span>
                    <h2 className="text-3xl font-bold uppercase tracking-tight text-white font-sans text-center">Reader & Steward Appreciations</h2>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    
                    {/* Testimonial 1 */}
                    <div className="bg-[#111936] p-8 rounded-2xl border border-slate-700/50 flex flex-col justify-between space-y-6">
                      <p className="text-sm font-medium italic text-slate-300 leading-relaxed">
                        "The user interface of the User Portal looks exactly like a high-end fintech application! Checking my active borrowings, due dates, and paid logs online saves me hours of checking manually at the counters."
                      </p>
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-[#6D5DF6]/25 rounded-full flex items-center justify-center font-bold text-xs text-[#6D5DF6]">
                          AM
                        </div>
                        <div>
                          <strong className="text-xs font-bold text-white block">Alex Mercer</strong>
                          <span className="text-[10px] text-zinc-400 font-medium uppercase tracking-wider">Student & Active Member</span>
                        </div>
                      </div>
                    </div>

                    {/* Testimonial 2 */}
                    <div className="bg-[#111936] p-8 rounded-2xl border border-slate-700/50 flex flex-col justify-between space-y-6">
                      <p className="text-sm font-medium italic text-slate-300 leading-relaxed">
                        "Managing overdues used to involve hundreds of paper slips. With the approval ledger, return processing, and fine tracking dashboards, we cut administrative turnaround by 90%."
                      </p>
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-[#8B5CF6]/25 rounded-full flex items-center justify-center font-bold text-xs text-[#8B5CF6]">
                          RC
                        </div>
                        <div>
                          <strong className="text-xs font-bold text-white block">Robert Carter</strong>
                          <span className="text-[10px] text-zinc-400 font-medium uppercase tracking-wider">Chief Librarian officer</span>
                        </div>
                      </div>
                    </div>

                  </div>

                </div>
              </section>

              {/* Popular Curated Books Grid */}
              <section className="bg-[#111936]/10 py-20 lg:py-28 text-left">
                <div className="max-w-7xl mx-auto px-6 space-y-12">
                  
                  <div className="text-center space-y-3">
                    <span className="text-xs uppercase tracking-widest font-extrabold text-[#6D5DF6] block">PUBLIC SHOWCASE</span>
                    <h2 className="text-2xl sm:text-3xl font-extrabold uppercase text-white">Popular Curated Volumes</h2>
                    <p className="text-xs text-slate-400 max-w-xl mx-auto leading-relaxed">Presenting dynamic computer science textbooks and literary classics currently indexed inside our database.</p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                    {state.books.map(bk => (
                      <div key={bk.id} className="bg-[#111936] border border-slate-800 rounded-2xl overflow-hidden shadow-md flex flex-col justify-between group hover:border-[#6D5DF6]/50 transition-all duration-200">
                        <div>
                          <div className="aspect-[4/3] bg-slate-900 relative overflow-hidden">
                            <img src={bk.coverUrl} className="w-full h-full object-cover group-hover:scale-105 duration-300" referrerPolicy="no-referrer" alt={bk.title} />
                            <span className="absolute top-3 right-3 text-[9px] font-bold tracking-wider bg-[#6D5DF6] text-white px-2.5 py-1 rounded-full uppercase">{bk.category}</span>
                          </div>
                          <div className="p-5 text-left space-y-1">
                            <span className="text-[9px] text-[#6D5DF6] font-mono font-bold tracking-wider">ISBN: {bk.isbn}</span>
                            <strong className="text-sm text-white leading-tight block truncate font-bold">{bk.title}</strong>
                            <span className="text-xs text-slate-350 block mt-0.5 font-sans">by {bk.author}</span>
                          </div>
                        </div>

                        <div className="p-5 pt-0">
                          <button onClick={() => onNavigate(`#/book/${bk.id}`)} className="text-[10px] uppercase tracking-wider w-full font-extrabold text-center text-white bg-[#050816] border border-[#6D5DF6]/20 hover:border-[#6D5DF6] py-2.5 rounded-xl transition-all cursor-pointer">
                            Inspect details
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                </div>
              </section>
            </motion.div>
          )}

          {/* ====================================================
              SUBVIEW: CATALOG (PUBLIC BOOK CATALOG)
              ==================================================== */}
          {activeSubPath === 'catalog' && (
            <motion.div
              key="catalog-subview"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.3 }}
              className="max-w-7xl mx-auto px-6 py-12 text-left space-y-8"
            >
              <div className="border-b border-[#6D5DF6]/15 pb-6">
                <span className="text-[10px] uppercase tracking-widest font-extrabold text-[#6D5DF6]">HOLDS DIRECTORY</span>
                <h1 className="text-3xl font-extrabold uppercase mt-1 text-white">
                  Explore Scholastic Bibliographies
                </h1>
                <p className="text-xs text-slate-400 mt-1 max-w-xl">
                  Inspect continuous holdings, identify specific category classifications, and track status parameters globally.
                </p>
              </div>

              {/* Catalog Search, Filter, Sort Utilities */}
              <div className="bg-[#111936] border border-[#6D5DF6]/15 rounded-2xl p-6 shadow-md text-left">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  
                  {/* Search bar */}
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                    <input
                      type="text"
                      className="w-full pl-10 pr-4 py-3 bg-[#050816]/75 border border-slate-750/80 rounded-xl text-xs text-white placeholder-slate-400 focus:outline-[#6D5DF6]"
                      placeholder="Title, Author, or ISBN..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>

                  {/* Filter classification */}
                  <div className="relative">
                    <span className="absolute left-3 top-1 text-[8px] font-bold text-slate-400 uppercase tracking-widest">Classification</span>
                    <select
                      className="w-full pl-3 pr-8 py-2.5 pt-4.5 bg-[#050816]/75 border border-slate-755 rounded-xl text-xs font-bold text-white focus:outline-[#6D5DF6]"
                      value={filterCategory}
                      onChange={(e) => setFilterCategory(e.target.value)}
                    >
                      {categories.map(cat => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </div>

                  {/* Sorting metric */}
                  <div className="relative">
                    <span className="absolute left-3 top-1 text-[8px] font-bold text-[#6D5DF6] uppercase tracking-widest">Sort Metric</span>
                    <select
                      className="w-full pl-3 pr-8 py-2.5 pt-4.5 bg-[#050816]/75 border border-slate-755 rounded-xl text-xs font-bold text-white focus:outline-[#6D5DF6]"
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as 'title' | 'newest')}
                    >
                      <option value="title">Alphabetical (A-Z)</option>
                      <option value="newest">Publish Date (Recent)</option>
                    </select>
                  </div>

                </div>
              </div>

              {/* Book cards catalog list */}
              {filteredBooks.length === 0 ? (
                <div className="py-20 text-center bg-[#111936] border border-[#6D5DF6]/15 rounded-2xl">
                  <BookOpen className="w-12 h-12 text-slate-500 mx-auto mb-3 animate-pulse" />
                  <h3 className="font-extrabold text-[#F5F2ED]">No search matches on shelf</h3>
                  <p className="text-xs text-slate-400 mt-1">Try modifying your filter keyword criteria.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  {filteredBooks.map(book => {
                    const isAvailable = book.availableCopies > 0;
                    return (
                      <div 
                        key={book.id} 
                        className="bg-[#111936] border border-slate-800 rounded-2xl overflow-hidden hover:border-[#6D5DF6]/45 transition-all duration-200 group flex flex-col justify-between"
                      >
                        <div>
                          {/* Image Box */}
                          <div className="h-44 bg-slate-900 relative overflow-hidden">
                            <img 
                              src={book.coverUrl} 
                              alt={book.title}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                            <span className="absolute top-2.5 right-2.5 text-[9px] font-bold bg-[#6D5DF6] text-white px-2.5 py-0.5 rounded-full uppercase">
                              {book.category}
                            </span>
                          </div>

                          {/* Details panel */}
                          <div className="p-4 text-left">
                            <span className="text-[9px] font-mono text-slate-400 block tracking-wider uppercase mb-1">ISBN {book.isbn}</span>
                            <h4 className="text-sm font-bold text-white truncate group-hover:text-[#6D5DF6] transition-colors">
                              {book.title}
                            </h4>
                            <span className="text-xs text-slate-400 truncate block mt-0.5">by {book.author}</span>
                          </div>
                        </div>

                        {/* Status tracker & details navigation */}
                        <div className="p-4 pt-0 space-y-3 font-sans">
                          <div className="pt-2.5 border-t border-slate-800 flex items-center justify-between text-xs">
                            <span className="text-slate-300">
                              Copies: <strong className="text-white font-extrabold">{book.availableCopies}</strong> / {book.totalCopies}
                            </span>
                            <span className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded font-mono ${
                              isAvailable ? 'bg-emerald-950/40 text-emerald-450 border border-emerald-800/30' : 'bg-red-950/40 text-red-450 border border-red-800/20'
                            }`}>
                              {isAvailable ? 'Available' : 'Reserved'}
                            </span>
                          </div>
                          <button
                            onClick={() => onNavigate(`#/book/${book.id}`)}
                            className="text-[10px] uppercase tracking-wider w-full font-extrabold text-center text-white bg-[#050816] hover:bg-[#050816]/70 border border-[#6D5DF6]/20 hover:border-[#6D5DF6] py-2 rounded-xl transition-all cursor-pointer"
                          >
                            Inspect Details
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
              SUBVIEW: ABOUT ARCHIVES
              ==================================================== */}
          {activeSubPath === 'about' && (
            <motion.div
              key="about-subview"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="max-w-4xl mx-auto px-6 py-16 text-left space-y-10"
            >
              <div className="border-b border-[#6D5DF6]/15 pb-6">
                <span className="text-xs uppercase tracking-widest font-extrabold text-[#6D5DF6]">OUR HISTORY</span>
                <h1 className="text-3xl font-extrabold text-white uppercase mt-1">About Our Academic Library</h1>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-xs text-slate-300 leading-relaxed font-sans">
                <div className="space-y-6">
                  <h3 className="text-sm font-bold uppercase text-white tracking-wide">The Digital Frontier</h3>
                  <p>
                    Established to bridge classical library storage with modern cloud networks, our Smart Library houses some of the most sought-after computing, engineering and architectural materials.
                  </p>
                  <p>
                    Our core mission lies in making academic discovery frictionless, transparent, and completely autonomous. No card indexes, no forgotten shelf labels, and zero overdue surprises.
                  </p>
                  
                  {/* Lively Library illustration */}
                  <div className="h-48 rounded-xl overflow-hidden relative border border-slate-800 shadow-md">
                    <img 
                      src={libraryRedAisle} 
                      alt="Scenic warm library interior architecture" 
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
                <div className="space-y-4 bg-[#111936] p-6 rounded-2xl border border-slate-800 flex flex-col justify-between">
                  <div className="space-y-4">
                    <h3 className="text-sm font-bold uppercase text-[#6D5DF6] tracking-wide">Core Standards</h3>
                    <ul className="space-y-2.5">
                      <li className="flex items-center gap-2">
                        <CheckCircle className="w-4 h-4 text-emerald-400 font-bold shrink-0" /> SLA: Automated desk circulation tracking
                      </li>
                      <li className="flex items-center gap-2">
                        <CheckCircle className="w-4 h-4 text-emerald-400 font-bold shrink-0" /> Inventory: Instant RFID book registration
                      </li>
                      <li className="flex items-center gap-2">
                        <CheckCircle className="w-4 h-4 text-emerald-400 font-bold shrink-0" /> Transparency: Live overdue logging and waivers
                      </li>
                      <li className="flex items-center gap-2">
                        <CheckCircle className="w-4 h-4 text-emerald-400 font-bold shrink-0" /> User Portal: Direct digital reservations
                      </li>
                    </ul>
                  </div>

                  <div className="pt-4 border-t border-slate-800">
                    <span className="block text-[10px] uppercase font-bold text-[#8B5CF6] tracking-widest mb-1">SYSTEM CAPACITY STATUS</span>
                    <p className="text-[10px] leading-relaxed text-slate-400">All databases and circulation queues are synced with instant backup nodes across 3 localized servers.</p>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* ====================================================
              SUBVIEW: CONTACT
              ==================================================== */}
          {activeSubPath === 'contact' && (
            <motion.div
              key="contact-subview"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="max-w-4xl mx-auto px-6 py-16 text-left"
            >
              <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
                <div className="md:col-span-5 space-y-6">
                  <div>
                    <span className="text-[10px] uppercase tracking-widest font-extrabold text-[#6D5DF6]">COMMUNICATION HUB</span>
                    <h2 className="text-2xl font-extrabold text-white uppercase mt-1">Get In Touch</h2>
                  </div>
                  <p className="text-xs text-slate-350 leading-relaxed font-sans">
                    Have feedback regarding books, circulation rules, or portal credential access? Reach out directly.
                  </p>

                  <div className="space-y-4 pt-4 text-xs text-slate-300">
                    <div className="flex items-center gap-3">
                      <MapPin className="w-5 h-5 text-[#6D5DF6]" />
                      <span>742 Evergreen Terr, Springfield</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <Phone className="w-5 h-5 text-[#8B5CF6]" />
                      <span>+1 (555) 867-5309</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <Mail className="w-5 h-5 text-[#A855F7]" />
                      <span>birtko5@gmail.com</span>
                    </div>
                  </div>
                </div>

                <div className="md:col-span-7 bg-[#111936] p-8 rounded-2xl border border-slate-800">
                  <form onSubmit={handleContactSubmit} className="space-y-4 text-xs font-sans">
                    {contactSent && (
                      <div className="bg-emerald-950/40 text-emerald-400 border border-emerald-800/30 p-3.5 rounded-xl font-bold">
                        Message Dispatch Successful! We will respond shortly.
                      </div>
                    )}
                    <div>
                      <label className="block font-semibold mb-1 uppercase tracking-wider text-slate-300">Your Full Name</label>
                      <input 
                        type="text" 
                        required
                        value={contactName}
                        onChange={e => setContactName(e.target.value)}
                        placeholder="Jane Doe" 
                        className="w-full px-4 py-3 bg-[#050816] border border-slate-700/80 rounded-xl focus:outline-[#6D5DF6]" 
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1 uppercase tracking-wider text-slate-300">Email Address</label>
                      <input 
                        type="email" 
                        required
                        value={contactEmail}
                        onChange={e => setContactEmail(e.target.value)}
                        placeholder="jane@library.com" 
                        className="w-full px-4 py-3 bg-[#050816] border border-slate-700/80 rounded-xl focus:outline-[#6D5DF6]" 
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1 uppercase tracking-wider text-slate-300">Message Content</label>
                      <textarea 
                        rows={4} 
                        required
                        value={contactMsg}
                        onChange={e => setContactMsg(e.target.value)}
                        placeholder="Write message here..." 
                        className="w-full px-4 py-3 bg-[#050816] border border-slate-700/80 rounded-xl focus:outline-[#6D5DF6]"
                      ></textarea>
                    </div>
                    <button type="submit" className="px-6 py-3 bg-gradient-to-r from-[#6D5DF6] to-[#8B5CF6] text-white font-bold rounded-xl uppercase tracking-wider hover:opacity-90 cursor-pointer">
                      Submit Message
                    </button>
                  </form>
                </div>
              </div>
            </motion.div>
          )}

          {/* ====================================================
              SUBVIEW: BOOK DETAILS (PUBLIC DETAIL SPECIFICATIONS)
              ==================================================== */}
          {activeSubPath === 'book-detail' && (() => {
            const currentBook = state.books.find(b => b.id === selectedBookId);
            if (!currentBook) {
              return (
                <div className="max-w-7xl mx-auto px-6 py-20 text-center space-y-4">
                  <ArrowLeft className="w-10 h-10 text-slate-400 mx-auto mb-2" />
                  <h3 className="font-bold text-[#F5F2ED] text-lg font-serif">Detailed specifications can not be parsed</h3>
                  <button onClick={() => onNavigate('#/catalog')} className="px-5 py-2 bg-[#6D5DF6] text-white text-xs font-semibold rounded-xl">
                    Return to Catalog
                  </button>
                </div>
              );
            }

            const isAvailable = currentBook.availableCopies > 0;

            return (
              <motion.div
                key="book-detail-subview"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.3 }}
                className="max-w-5xl mx-auto px-6 py-12 text-left space-y-6 animate-fade-in"
              >
                <div>
                  <button onClick={() => onNavigate('#/catalog')} className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#6D5DF6] hover:text-[#8B5CF6] transition-colors bg-[#111936] px-4 py-2 rounded-xl border border-slate-700/70 cursor-pointer">
                    <ArrowLeft className="w-4 h-4 animate-pulse" /> Back to Books
                  </button>
                </div>

                <div className="bg-[#111936] border border-[#6D5DF6]/20 rounded-2xl overflow-hidden shadow-2xl grid grid-cols-1 md:grid-cols-3">
                  
                  {/* Left side book cover */}
                  <div className="md:col-span-1 bg-[#050816] p-8 flex items-center justify-center border-r border-slate-800">
                    <div className="w-48 h-72 rounded-xl shadow-lg shadow-[#050816] overflow-hidden border border-slate-700/40">
                      <img 
                        src={currentBook.coverUrl} 
                        alt={currentBook.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>

                  {/* Right side detailed text info */}
                  <div className="md:col-span-2 p-8 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center gap-2 mb-3">
                        <span className="bg-[#6D5DF6]/10 border border-[#6D5DF6]/25 text-[#8B5CF6] text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full">
                          {currentBook.category}
                        </span>
                        <span className="text-xs text-slate-450 font-mono">ISBN {currentBook.isbn}</span>
                      </div>

                      <h2 className="text-2xl md:text-3xl font-extrabold text-white leading-tight uppercase font-sans">
                        {currentBook.title}
                      </h2>
                      
                      <span className="text-sm font-medium text-slate-350 block mt-1">
                        by <strong className="text-[#6D5DF6]">{currentBook.author}</strong>
                      </span>

                      <div className="mt-4 text-xs text-slate-300 leading-relaxed border-t border-slate-800 pt-4 max-w-2xl font-sans">
                        <h4 className="font-bold text-white mb-1.5 uppercase tracking-wider text-[#6D5DF6]">Volume Description</h4>
                        <p>{currentBook.description}</p>
                      </div>

                      <div className="grid grid-cols-2 gap-4 mt-6 border-t border-slate-800 pt-4 text-xs font-sans">
                        <div>
                          <span className="text-slate-450 uppercase tracking-widest text-[9px] font-bold block">Publisher</span>
                          <strong className="text-white">{currentBook.publisher}</strong>
                        </div>
                        <div>
                          <span className="text-slate-450 uppercase tracking-widest text-[9px] font-bold block">Publication Year</span>
                          <strong className="text-white">{currentBook.publishYear}</strong>
                        </div>
                        <div>
                          <span className="text-slate-450 uppercase tracking-widest text-[9px] font-bold block">Gross Archive Pool</span>
                          <strong className="text-white">{currentBook.totalCopies} units</strong>
                        </div>
                        <div>
                          <span className="text-slate-450 uppercase tracking-widest text-[9px] font-bold block">Available on Shelves</span>
                          <strong className="text-emerald-400 font-extrabold">{currentBook.availableCopies} available</strong>
                        </div>
                      </div>
                    </div>

                    {/* Operational Actions */}
                    <div className="mt-8 border-t border-slate-800 pt-6">
                      <div className="flex flex-col sm:flex-row items-stretch gap-4">
                        
                        {currentUser ? (
                          <div className="space-y-3 bg-[#050816]/70 p-4 rounded-xl border border-[#6D5DF6]/10 w-full text-left font-sans">
                            <span className="text-xs text-slate-300 block leading-relaxed">
                              Identifier Detected: <strong className="text-[#6D5DF6]">{currentUser.name} ({currentUser.role})</strong>. Please open your secure Member Gateway to request units directly.
                            </span>
                            <button
                              onClick={() => {
                                if (currentUser.role === 'ADMIN') onNavigate('#/admin/dashboard');
                                else if (currentUser.role === 'LIBRARIAN') onNavigate('#/librarian/dashboard');
                                else onNavigate('#/user/dashboard');
                              }}
                              className="bg-[#6D5DF6] hover:bg-[#6D5DF6]/90 text-white font-extrabold text-xs uppercase tracking-wider px-6 py-3 rounded-lg shadow-md transition-all cursor-pointer"
                            >
                              Open My Dashboard Desk
                            </button>
                          </div>
                        ) : (
                          <div className="bg-[#050816]/70 border border-[#6D5DF6]/20 p-4 rounded-xl w-full flex flex-col sm:flex-row items-center justify-between gap-4 font-sans">
                            <div className="text-left">
                              <strong className="text-xs text-white block font-bold uppercase">Want to borrow this resource?</strong>
                              <span className="text-[11px] text-slate-400 block mt-0.5">Authorize credentials or register a profile catalog to request borrow processing.</span>
                            </div>
                            <div className="flex gap-2.5 shrink-0 w-full sm:w-auto">
                              <button
                                onClick={() => onNavigate('#/login')}
                                className="bg-[#6D5DF6] hover:bg-[#8B5CF6] text-white font-extrabold text-[10px] uppercase tracking-wider px-5 py-3 rounded-lg flex-1 sm:flex-initial cursor-pointer"
                              >
                                Sign In
                              </button>
                              <button
                                onClick={() => onNavigate('#/register')}
                                className="bg-[#111936] hover:bg-slate-900 border border-slate-700 text-white font-extrabold text-[10px] uppercase tracking-wider px-5 py-3 rounded-lg flex-1 sm:flex-initial cursor-pointer"
                              >
                                Register
                              </button>
                            </div>
                          </div>
                        )}

                      </div>
                    </div>

                  </div>
                </div>
              </motion.div>
            );
          })()}
        </AnimatePresence>
      </main>

      {/* Modern responsive Footer */}
      <footer className="border-t border-[#6D5DF6]/15 bg-[#111936] text-slate-400 py-12 text-xs font-sans relative z-10">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-4 gap-8 text-left">
          
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-white">
              <BookOpen className="w-5 h-5 text-[#6D5DF6]" />
              <strong className="text-sm font-black uppercase tracking-wider">SMART LIBRARY</strong>
            </div>
            <p className="leading-relaxed text-slate-400 text-[11px]">
              A complete production-ready platform featuring real-time checkout approval queues, granular inventory checklists, and automatic overdue liability registers.
            </p>
          </div>

          <div className="space-y-3">
            <h5 className="text-xs font-bold uppercase tracking-wider text-[#6D5DF6]">Scholastic Shelves</h5>
            <div className="flex flex-col gap-2">
              <button onClick={() => onNavigate('#/catalog')} className="text-slate-400 hover:text-white transition-colors cursor-pointer text-left">Technology Code</button>
              <button onClick={() => onNavigate('#/catalog')} className="text-slate-400 hover:text-white transition-colors cursor-pointer text-left">Computer Science</button>
              <button onClick={() => onNavigate('#/catalog')} className="text-slate-400 hover:text-white transition-colors cursor-pointer text-left">Classical Literature</button>
            </div>
          </div>

          <div className="space-y-3">
            <h5 className="text-xs font-bold uppercase tracking-wider text-[#8B5CF6]">Platform Resources</h5>
            <div className="flex flex-col gap-2">
              <button onClick={() => onNavigate('#/')} className="text-slate-400 hover:text-white transition-colors cursor-pointer text-left">Security Standards</button>
              <button onClick={() => onNavigate('#/')} className="text-[#8B5CF6] hover:text-[#A855F7] transition-colors cursor-pointer text-left font-bold font-mono text-[10px]">API ENDPOINTS LIVE</button>
              <button onClick={() => onNavigate('#/')} className="text-slate-400 hover:text-white transition-colors cursor-pointer text-left">Usage Policy</button>
            </div>
          </div>

          <div className="space-y-3">
            <h5 className="text-xs font-bold uppercase tracking-wider text-[#A855F7]">Physical Desks</h5>
            <span className="block text-slate-400 leading-relaxed text-[11px]">
              Springfield Civic Archives<br />
              Central Circulation Ring<br />
              Open Hours: 08:00 - 19:00 UTC
            </span>
          </div>

        </div>

        <div className="max-w-7xl mx-auto px-6 mt-8 pt-8 border-t border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-4 text-slate-400 text-[11px]">
          <span>&copy; {new Date().getFullYear()} Smart Library Systems Incorporated. All rights reserved.</span>
          <div className="flex items-center gap-4 text-[10px] font-bold uppercase tracking-wider">
            <button onClick={() => onNavigate('#/')} className="hover:text-white transition-colors">Privacy Shield</button>
            <button onClick={() => onNavigate('#/')} className="hover:text-white transition-colors">Audit Certificate</button>
          </div>
        </div>
      </footer>

    </div>
  );
};
