/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { useDatabase } from '../context/DatabaseContext';
import { Book, BookCopy, BorrowRecord, BorrowRequest, Fine, User, BookCondition, BookCopyStatus } from '../types';
import { 
  BookOpen, LayoutDashboard, Database, History, CreditCard, 
  User as UserIcon, LogOut, Bell, Search, Filter, Plus, Edit2, 
  Trash2, Check, X, AlertTriangle, RefreshCw, Star, Info, 
  UserCheck, CornerDownLeft, CircleDot, Mail, AppWindow, Clock, 
  FileText, Coins, Sparkles, CheckCircle2, ShoppingBag, Eye, ShieldAlert, CheckCircle, BarChart3, HelpCircle, FileDown, ShieldCheck
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface LibrarianPortalProps {
  onNavigate: (hashPath: string) => void;
}

export const LibrarianPortal: React.FC<LibrarianPortalProps> = ({ onNavigate }) => {
  const { 
    state, 
    currentUser, 
    logout, 
    addBook, 
    updateBook, 
    deleteBook,
    updateCopyStatus,
    approveBorrowRequest, 
    rejectBorrowRequest, 
    assignBorrowerDirectly, 
    processReturn,
    issueFine, 
    payFine,
    adminCreateUser,
    updateUser
  } = useDatabase();

  // Active Tab: Dashboard | Books | Borrow Requests | Approvals & Returns | Inventory | Members | Fine Management | Reports | Notifications
  const [activeTab, setActiveTab] = useState<'dashboard' | 'books' | 'requests' | 'returns' | 'inventory' | 'members' | 'fines' | 'reports' | 'notifications'>('dashboard');

  // Member Manager states (Add / Edit)
  const [showMemberModal, setShowMemberModal] = useState(false);
  const [editingMember, setEditingMember] = useState<User | null>(null);
  const [memberName, setMemberName] = useState('');
  const [memberEmail, setMemberEmail] = useState('');
  const [memberPhone, setMemberPhone] = useState('');
  const [memberAddress, setMemberAddress] = useState('');
  const [memberError, setMemberError] = useState('');

  // Search keyword filters
  const [inventorySearch, setInventorySearch] = useState('');
  const [memberSearch, setMemberSearch] = useState('');
  const [requestSearch, setRequestSearch] = useState('');
  const [copySearch, setCopySearch] = useState('');

  // Inventory / Book Creator States
  const [showAddBookModal, setShowAddBookModal] = useState(false);
  const [editingBook, setEditingBook] = useState<Book | null>(null);
  const [bookTitle, setBookTitle] = useState('');
  const [bookAuthor, setBookAuthor] = useState('');
  const [bookIsbn, setBookIsbn] = useState('');
  const [bookCategory, setBookCategory] = useState('Technology');
  const [bookDesc, setBookDesc] = useState('');
  const [bookPublisher, setBookPublisher] = useState('');
  const [bookYear, setBookYear] = useState(2026);
  const [bookCopiesCount, setBookCopiesCount] = useState(3);
  const [bookCover, setBookCover] = useState('');

  // Direct assigning or checkout States
  const [assigningBook, setAssigningBook] = useState<Book | null>(null);
  const [assignUser, setAssignUser] = useState('');
  const [assignCopy, setAssignCopy] = useState('');
  const [assignNotes, setAssignNotes] = useState('Direct assignment at desk');
  const [assignDueDate, setAssignDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    return d.toISOString().split('T')[0];
  });

  // Approval Modal States
  const [selectedRequestToApprove, setSelectedRequestToApprove] = useState<BorrowRequest | null>(null);
  const [approveCopyId, setApproveCopyId] = useState('');
  const [approvalNotes, setApprovalNotes] = useState('Issued copy approved');
  const [approvalDueDate, setApprovalDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    return d.toISOString().split('T')[0];
  });

  // Rejection States
  const [rejectingRequest, setRejectingRequest] = useState<BorrowRequest | null>(null);
  const [rejectionNotes, setRejectionNotes] = useState('');

  // Return Processing States
  const [selectedRecordToReturn, setSelectedRecordToReturn] = useState<BorrowRecord | null>(null);
  const [returnDate, setReturnDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [returnCondition, setReturnCondition] = useState<BookCondition>('GOOD');
  const [returnResult, setReturnResult] = useState<{ overdueDays: number; fineAmount: number } | null>(null);

  // Manual Fine States
  const [showIssueFineModal, setShowIssueFineModal] = useState(false);
  const [fineUser, setFineUser] = useState('');
  const [fineBook, setFineBook] = useState('');
  const [fineAmt, setFineAmt] = useState(5.00);
  const [fineReason, setFineReason] = useState('Book spine / spill damage maintenance');

  // Copy status update states
  const [updatingCopyItem, setUpdatingCopyItem] = useState<BookCopy | null>(null);
  const [newCopyStatus, setNewCopyStatus] = useState<BookCopyStatus>('AVAILABLE');

  // Notifications filtering for librarian review and alerts
  const today = new Date().toISOString().split('T')[0];

  // Core metrics derived memo
  const metrics = useMemo(() => {
    const pendingReqs = state.borrowRequests.filter(r => r.status === 'PENDING').length;
    const activeBorrowings = state.borrowRecords.filter(r => r.status === 'BORROWED').length;
    
    // Calculate overdue books count based on today's date vs. record's due date
    const overdues = state.borrowRecords.filter(r => r.status === 'BORROWED' && r.dueDate < today).length;
    
    const activeMembers = state.users.filter(u => u.role === 'USER').length;
    const booksAvailable = state.books.reduce((sum, b) => sum + b.availableCopies, 0);
    
    // Sum all PAID fine payments where paymentDate is within the current calendar month
    const currentMonthPrefix = today.substring(0, 7); // e.g. "2026-06"
    const monthlyFineRevenue = state.finePayments
      .filter(p => {
        const isCurrentMonth = p.paymentDate && p.paymentDate.startsWith(currentMonthPrefix);
        const associatedFine = state.fines.find(f => f.id === p.fineId);
        const isPaid = associatedFine ? associatedFine.status === 'PAID' : true;
        return isCurrentMonth && isPaid;
      })
      .reduce((sum, p) => sum + p.amountPaid, 0);

    // Outstanding Fines
    const outstandingFines = state.fines
      .filter(f => f.status === 'UNPAID')
      .reduce((sum, f) => sum + f.amount, 0);

    return {
      pendingReqs,
      activeBorrowings,
      overdues,
      activeMembers,
      monthlyFineRevenue,
      outstandingFines
    };
  }, [state, today]);

  // Handle direct assignment submit
  const handleDirectAssignSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!assigningBook || !assignUser || !assignCopy) return;

    const issueDate = new Date().toISOString().split('T')[0];
    assignBorrowerDirectly(assigningBook.id, assignUser, assignCopy, issueDate, assignDueDate, assignNotes);
    setAssigningBook(null);
    setAssignUser('');
    setAssignCopy('');
    setAssignNotes('Direct assignment at desk');
    setActiveTab('requests');
  };

  // Handle borrow request approval
  const handleApprovalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRequestToApprove || !approveCopyId) return;

    const issueDate = new Date().toISOString().split('T')[0];
    approveBorrowRequest(selectedRequestToApprove.id, approveCopyId, issueDate, approvalDueDate, approvalNotes);
    setSelectedRequestToApprove(null);
    setApproveCopyId('');
    setApprovalNotes('Issued copy approved');
  };

  // Handle borrow request rejection
  const handleRejectionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectingRequest) return;

    rejectBorrowRequest(rejectingRequest.id, rejectionNotes || 'Requested copy currently reserved or ineligible');
    setRejectingRequest(null);
    setRequestingNotes('');
  };

  const setRequestingNotes = (val: string) => {
    setRejectionNotes(val);
  };

  // Process return submission
  const handleReturnSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRecordToReturn) return;

    const res = processReturn(selectedRecordToReturn.id, returnDate, returnCondition);
    setReturnResult({ overdueDays: res.overdueDays, fineAmount: res.fineAmount });
    setTimeout(() => {
      setSelectedRecordToReturn(null);
      setReturnResult(null);
    }, 4500);
  };

  const handleCopyStatusSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!updatingCopyItem) return;
    updateCopyStatus(updatingCopyItem.id, newCopyStatus);
    setUpdatingCopyItem(null);
  };

  // Submit manual fine issuance
  const handleIssueFineSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fineUser || !fineAmt) return;

    issueFine(fineUser, fineBook || undefined, fineAmt, fineReason);
    setShowIssueFineModal(false);
    setFineUser('');
    setFineBook('');
    setFineAmt(5.00);
    setFineReason('Book spine / spill damage maintenance');
  };

  // Create or Update Book Submit
  const handleBookSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookTitle || !bookAuthor || !bookIsbn) return;

    const coverUrl = bookCover || 'https://images.unsplash.com/photo-1543002588-bfa74002ed7e?auto=format&fit=crop&q=80&w=400';

    if (editingBook) {
      updateBook({
        ...editingBook,
        title: bookTitle,
        author: bookAuthor,
        isbn: bookIsbn,
        category: bookCategory,
        description: bookDesc,
        publisher: bookPublisher,
        publishYear: bookYear,
        coverUrl
      });
      setEditingBook(null);
    } else {
      addBook(bookTitle, bookAuthor, bookIsbn, bookCategory, bookDesc, bookPublisher, bookYear, bookCopiesCount, coverUrl);
      setShowAddBookModal(false);
    }

    // Reset fields
    setBookTitle('');
    setBookAuthor('');
    setBookIsbn('');
    setBookCategory('Technology');
    setBookDesc('');
    setBookPublisher('');
    setBookYear(2026);
    setBookCopiesCount(3);
    setBookCover('');
  };

  // Create or Update Member Submit
  const handleMemberSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setMemberError('');
    if (!memberName.trim() || !memberEmail.trim()) {
      setMemberError('Name and Email are required.');
      return;
    }

    if (editingMember) {
      updateUser(editingMember.id, {
        name: memberName.trim(),
        email: memberEmail.trim(),
        phone: memberPhone.trim(),
        address: memberAddress.trim()
      });
      setShowMemberModal(false);
      setEditingMember(null);
    } else {
      const success = adminCreateUser(
        memberName.trim(),
        memberEmail.trim(),
        'USER',
        memberAddress.trim(),
        memberPhone.trim()
      );
      if (!success) {
        setMemberError('Email already registered in the system.');
        return;
      }
      setShowMemberModal(false);
    }
  };

  if (!currentUser) return null;

  // Book categories for statistics
  const categoriesList = ['ALL', 'Technology', 'Computer Science', 'Classics'];

  // Under-stocked book indicators (inventory alert levels)
  const inventoryAlertBooks = state.books.filter(b => b.availableCopies <= 1);

  // Filtering datasets
  const pendingRequestsList = state.borrowRequests.filter(r => r.status === 'PENDING');
  const pastApprovalsList = state.borrowRecords;
  const studentMembersList = state.users.filter(u => u.role === 'USER');
  const activeFinesList = state.fines;

  return (
    <div id="librarian-portal-root" className="min-h-screen bg-[#050816] flex text-white font-sans antialiased relative selection:bg-[#6D5DF6]">
      
      {/* Background Visual glow lights */}
      <div className="absolute top-10 left-10 w-96 h-96 rounded-full bg-[#6D5DF6]/5 blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-10 right-10 w-96 h-96 rounded-full bg-[#A855F7]/5 blur-[120px] pointer-events-none"></div>

      {/* Sidebar navigation */}
      <aside className="w-64 bg-[#111936] text-white hidden md:flex flex-col border-r border-[#6D5DF6]/15 z-30 shrink-0">
        <div className="p-6 border-b border-[#6D5DF6]/15">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-tr from-[#6D5DF6] to-[#7C4DFF] rounded-xl flex items-center justify-center shadow-lg shadow-[#6D5DF6]/20">
              <RefreshCw className="w-5.5 h-5.5 text-white animate-spin-slow" />
            </div>
            <div className="text-left">
              <h1 className="text-xs font-black uppercase tracking-widest text-white leading-tight">SMART LIBRARY</h1>
              <span className="text-[9px] text-[#A855F7] font-bold uppercase tracking-widest block mt-0.5">Librarian Suite</span>
            </div>
          </div>
        </div>

        {/* User Identity block */}
        <div className="p-4 border-b border-[#6D5DF6]/10 flex items-center gap-3 bg-[#050816]/30 text-left">
          <div className="w-9 h-9 rounded-xl bg-[#7C4DFF] text-white flex items-center justify-center font-bold text-sm uppercase">
            {currentUser.name.split(' ').map(n=>n[0]).join('')}
          </div>
          <div className="min-w-0 flex-1">
            <h4 className="text-xs font-bold text-white truncate">{currentUser.name}</h4>
            <span className="text-[9px] text-[#A855F7] font-bold uppercase tracking-widest block font-mono">STATION STEWARD</span>
          </div>
        </div>

        <nav className="flex-grow p-4 space-y-1 text-left">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-xs uppercase tracking-wider font-bold transition-all cursor-pointer ${
              activeTab === 'dashboard' ? 'bg-[#6D5DF6] text-white shadow-md' : 'text-slate-400 hover:bg-[#050816]/50 hover:text-white'
            }`}
          >
            <LayoutDashboard className="w-4.5 h-4.5" />
            Dashboard Center
          </button>

          <button
            onClick={() => setActiveTab('books')}
            className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-xs uppercase tracking-wider font-bold transition-all cursor-pointer ${
              activeTab === 'books' ? 'bg-[#6D5DF6] text-white shadow-md' : 'text-slate-400 hover:bg-[#050816]/50 hover:text-white'
            }`}
          >
            <Database className="w-4.5 h-4.5" />
            Shelf Books list
          </button>

          <button
            onClick={() => setActiveTab('requests')}
            className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-xs uppercase tracking-wider font-bold transition-all cursor-pointer ${
              activeTab === 'requests' ? 'bg-[#6D5DF6] text-white shadow-md' : 'text-slate-400 hover:bg-[#050816]/50 hover:text-white'
            }`}
          >
            <Clock className="w-4.5 h-4.5" />
            Borrow Requests
            {metrics.pendingReqs > 0 && (
              <span className="ml-auto bg-[#EF4444] text-white text-[9px] font-mono font-black px-1.5 py-0.2 rounded-full">{metrics.pendingReqs}</span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('returns')}
            className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-xs uppercase tracking-wider font-bold transition-all cursor-pointer ${
              activeTab === 'returns' ? 'bg-[#6D5DF6] text-white shadow-md' : 'text-slate-400 hover:bg-[#050816]/50 hover:text-white'
            }`}
          >
            <History className="w-4.5 h-4.5" />
            Approvals & Returns
          </button>

          <button
            onClick={() => setActiveTab('inventory')}
            className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-xs uppercase tracking-wider font-bold transition-all cursor-pointer ${
              activeTab === 'inventory' ? 'bg-[#6D5DF6] text-white shadow-md' : 'text-slate-400 hover:bg-[#050816]/50 hover:text-white'
            }`}
          >
            <Bell className="w-4.5 h-4.5 text-[#A855F7]" />
            Holding Inventory
          </button>

          <button
            onClick={() => setActiveTab('members')}
            className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-xs uppercase tracking-wider font-bold transition-all cursor-pointer ${
              activeTab === 'members' ? 'bg-[#6D5DF6] text-white shadow-md' : 'text-slate-400 hover:bg-[#050816]/50 hover:text-white'
            }`}
          >
            <UserIcon className="w-4.5 h-4.5" />
            Reader Members
          </button>

          <button
            onClick={() => setActiveTab('fines')}
            className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-xs uppercase tracking-wider font-bold transition-all cursor-pointer ${
              activeTab === 'fines' ? 'bg-[#6D5DF6] text-white shadow-md' : 'text-slate-400 hover:bg-[#050816]/50 hover:text-white'
            }`}
          >
            <Coins className="w-4.5 h-4.5 text-amber-400" />
            Fine Management
          </button>

          <button
            onClick={() => setActiveTab('reports')}
            className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-xs uppercase tracking-wider font-bold transition-all cursor-pointer ${
              activeTab === 'reports' ? 'bg-[#6D5DF6] text-white shadow-md' : 'text-slate-400 hover:bg-[#050816]/50 hover:text-white'
            }`}
          >
            <FileText className="w-4.5 h-4.5 text-[#8B5CF6]" />
            Reports Desk
          </button>

          <button
            onClick={() => setActiveTab('notifications')}
            className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-xs uppercase tracking-wider font-bold transition-all cursor-pointer ${
              activeTab === 'notifications' ? 'bg-[#6D5DF6] text-white shadow-md' : 'text-slate-400 hover:bg-[#050816]/50 hover:text-white'
            }`}
          >
            <Bell className="w-4.5 h-4.5" />
            Notifications
          </button>
        </nav>

        <div className="p-4 border-t border-[#6D5DF6]/15">
          <button
            onClick={() => {
              logout();
              onNavigate('#/');
            }}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 border border-[#EF4444]/35 hover:bg-[#EF4444]/10 rounded-xl text-xs font-bold uppercase tracking-wider text-[#EF4444] transition-all cursor-pointer"
          >
            <LogOut className="w-4.5 h-4.5" />
            Disconnect Portal
          </button>
        </div>
      </aside>

      {/* Main content viewport */}
      <div className="flex-grow min-w-0 flex flex-col justify-between overflow-y-auto min-h-screen">
        
        {/* Header */}
        <header className="h-20 border-b border-[#6D5DF6]/15 bg-[#111936]/80 backdrop-blur-md px-6 flex items-center justify-between sticky top-0 z-20 shrink-0">
          <div className="text-left">
            <span className="text-[10px] text-[#A855F7] font-mono font-bold tracking-widest uppercase block">Steward operations center</span>
            <h2 className="text-sm font-black uppercase tracking-widest text-white mt-0.5">
              {activeTab === 'dashboard' && 'Academic circulation matrix'}
              {activeTab === 'books' && 'Resource catalogue shelf'}
              {activeTab === 'requests' && 'Borrow reservation petitions'}
              {activeTab === 'returns' && 'Return check-ins & clearance'}
              {activeTab === 'inventory' && 'Granular physical units tracking'}
              {activeTab === 'members' && 'Verified subscriber registry'}
              {activeTab === 'fines' && 'Liability ledger and Settle desk'}
              {activeTab === 'reports' && 'Exportable transaction metrics'}
              {activeTab === 'notifications' && 'System clearances & logs'}
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => onNavigate('#/')}
              className="text-[10px] font-black uppercase text-slate-400 hover:text-white transition-colors bg-[#050816] px-4 py-2 border border-slate-700/60 rounded-xl cursor-pointer"
            >
              Public Index
            </button>
            <div className="flex items-center gap-2 bg-[#111936] text-[#A855F7] px-3.5 py-1.5 rounded-xl border border-[#A855F7]/25 font-bold uppercase text-[10px] tracking-wider">
              <UserCheck className="w-3.5 h-3.5 text-[#A855F7]" />
              Staff Desk ID: RSC-24
            </div>
          </div>
        </header>

        {/* Content canvas */}
        <main className="p-6 flex-grow text-left space-y-6">
          <AnimatePresence mode="wait">
            
            {/* ====================================================
                TAB 1: DASHBOARD (PRIMARY REDESIGN)
                ==================================================== */}
            {activeTab === 'dashboard' && (
              <motion.div
                key="dashboard"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="space-y-10 w-full"
              >
                {/* 6 Key KPIs - Responsive 4-Column Layout */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 text-left">
                  
                  {/* Pending Borrow Requests */}
                  <div className="bg-[#111936] border border-yellow-500/35 p-6.5 rounded-2xl flex flex-col justify-between shadow-lg relative overflow-hidden bg-gradient-to-tr from-[#111936] to-[#2b240f]/50 min-h-[140px] transition-transform hover:scale-[1.01]">
                    <span className="text-slate-400 text-xs uppercase font-extrabold tracking-wider block">Pending Borrow Requests</span>
                    <strong className="text-4xl font-extrabold text-yellow-450 block mt-3 font-mono text-yellow-400">{metrics.pendingReqs}</strong>
                    <span className="text-[10px] text-zinc-400 block mt-2">Requires review and copy matching</span>
                    <div className="absolute right-5 bottom-5 text-yellow-500/10"><Clock className="w-12 h-12" /></div>
                  </div>

                  {/* Active Borrowings */}
                  <div className="bg-[#111936] border border-cyan-500/35 p-6.5 rounded-2xl flex flex-col justify-between shadow-lg relative overflow-hidden bg-gradient-to-tr from-[#111936] to-[#041a24]/50 min-h-[140px] transition-transform hover:scale-[1.01]">
                    <span className="text-slate-400 text-xs uppercase font-extrabold tracking-wider block">Active Borrowings</span>
                    <strong className="text-4xl font-extrabold text-[#06B6D4] block mt-3 font-mono">{metrics.activeBorrowings}</strong>
                    <span className="text-[10px] text-zinc-400 block mt-2">Books currently out with subscribers</span>
                    <div className="absolute right-5 bottom-5 text-cyan-500/15"><ShoppingBag className="w-12 h-12" /></div>
                  </div>

                  {/* Overdue Books */}
                  <div className="bg-[#111936] border border-red-500/35 p-6.5 rounded-2xl flex flex-col justify-between shadow-lg relative overflow-hidden bg-gradient-to-tr from-[#111936] to-[#240c0e]/50 min-h-[140px] transition-transform hover:scale-[1.01]">
                    <span className="text-slate-400 text-xs uppercase font-extrabold tracking-wider block">Overdue Books</span>
                    <strong className="text-4xl font-extrabold text-red-400 block mt-3 font-mono">{metrics.overdues}</strong>
                    <span className="text-[10px] text-zinc-400 block mt-2">Returned date threshold exceeded</span>
                    <div className="absolute right-5 bottom-5 text-red-500/15"><AlertTriangle className="w-12 h-12" /></div>
                  </div>

                  {/* Active Members */}
                  <div className="bg-[#111936] border border-[#6D5DF6]/35 p-6.5 rounded-2xl flex flex-col justify-between shadow-lg relative overflow-hidden bg-gradient-to-tr from-[#111936] to-[#120f26]/50 min-h-[140px] transition-transform hover:scale-[1.01]">
                    <span className="text-slate-400 text-xs uppercase font-extrabold tracking-wider block">Active Members</span>
                    <strong className="text-4xl font-extrabold text-[#6D5DF6] block mt-3 font-mono">{metrics.activeMembers}</strong>
                    <span className="text-[10px] text-zinc-400 block mt-2">Active readers on this platform</span>
                    <div className="absolute right-5 bottom-5 text-[#6D5DF6]/15"><UserIcon className="w-12 h-12" /></div>
                  </div>

                  {/* Monthly Fine Revenue */}
                  <div className="bg-[#111936] border border-[#A855F7]/35 p-6.5 rounded-2xl flex flex-col justify-between shadow-lg relative overflow-hidden bg-gradient-to-tr from-[#111936] to-[#1a133d]/50 min-h-[140px] transition-transform hover:scale-[1.01]">
                    <span className="text-slate-400 text-xs uppercase font-extrabold tracking-wider block">Monthly Fine Revenue</span>
                    <strong className="text-4xl font-extrabold text-[#A855F7] block mt-3 font-mono">${metrics.monthlyFineRevenue.toFixed(2)}</strong>
                    <span className="text-[10px] text-zinc-400 block mt-2">Settled payments inside active month</span>
                    <div className="absolute right-5 bottom-5 text-[#A855F7]/15"><Coins className="w-12 h-12" /></div>
                  </div>

                  {/* Outstanding Fines */}
                  <div className="bg-[#111936] border border-orange-500/35 p-6.5 rounded-2xl flex flex-col justify-between shadow-lg relative overflow-hidden bg-gradient-to-tr from-[#111936] to-[#26150a]/50 min-h-[140px] transition-transform hover:scale-[1.01]">
                    <span className="text-slate-400 text-xs uppercase font-extrabold tracking-wider block">Outstanding Fines</span>
                    <strong className="text-4xl font-extrabold text-orange-400 block mt-3 font-mono">${metrics.outstandingFines.toFixed(2)}</strong>
                    <span className="text-[10px] text-zinc-400 block mt-2">Active pending fine assets</span>
                    <div className="absolute right-5 bottom-5 text-orange-500/15"><AlertTriangle className="w-12 h-12" /></div>
                  </div>

                </div>

                {/* Charts Area (Custom CSS/SVG layout) */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  
                  {/* Chart 1: Borrow Trends Spline Splendid Line */}
                  <div className="bg-[#111936] border border-slate-800 rounded-xl p-5 space-y-4">
                    <div className="flex justify-between items-center pb-2">
                      <span className="text-xs uppercase font-extrabold tracking-wider text-white">Daily Borrowing Trends</span>
                      <span className="text-[10px] text-[#6D5DF6] font-mono">Last 7 days</span>
                    </div>
                    {/* SVG Spline */}
                    <div className="h-44 bg-[#050816] rounded-lg border border-slate-900 flex items-end justify-between p-4 relative overflow-hidden">
                      <div className="absolute inset-0 grid grid-rows-3 text-[8px] text-slate-650 opacity-40 font-mono p-2">
                        <div className="border-b border-slate-800/60 pb-1">30 unit check</div>
                        <div className="border-b border-slate-800/60 pb-1">15 unit check</div>
                        <div>0 check</div>
                      </div>
                      
                      {/* Spline SVG path */}
                      <svg className="absolute inset-0 w-full h-full" viewBox="0 0 300 150">
                        <defs>
                          <linearGradient id="gradient-spline" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#6D5DF6" stopOpacity="0.4" />
                            <stop offset="100%" stopColor="#6D5DF6" stopOpacity="0" />
                          </linearGradient>
                        </defs>
                        {/* Area */}
                        <path d="M 10 130 Q 50 80 90 100 T 170 50 T 250 40 T 290 90 L 290 150 L 10 150 Z" fill="url(#gradient-spline)" />
                        {/* Line */}
                        <path d="M 10 130 Q 50 80 90 100 T 170 50 T 250 40 T 290 90" fill="none" stroke="#6D5DF6" strokeWidth="3" />
                        {/* Glowing dots */}
                        <circle cx="90" cy="100" r="4" fill="#A855F7" className="animate-ping" />
                        <circle cx="90" cy="100" r="3.5" fill="#white" />
                        <circle cx="250" cy="40" r="4" fill="#6D5DF6" />
                      </svg>
                      
                      {/* Bottom axis */}
                      <div className="absolute bottom-1.5 left-2 right-2 flex justify-between text-[9px] text-slate-400 font-mono">
                        <span>Mon</span>
                        <span>Tue</span>
                        <span>Wed</span>
                        <span>Thu</span>
                        <span>Fri</span>
                        <span>Sat</span>
                        <span>Sun</span>
                      </div>
                    </div>
                  </div>

                  {/* Chart 2: Monthly Category Distribution Bar Chart */}
                  <div className="bg-[#111936] border border-slate-800 rounded-xl p-5 space-y-4">
                    <div className="flex justify-between items-center pb-2">
                      <span className="text-xs uppercase font-extrabold tracking-wider text-white">Monthly Category Density</span>
                      <span className="text-[10px] text-[#A855F7] font-mono">Volume breakdown</span>
                    </div>
                    {/* SVG/HTML Bar Chart */}
                    <div className="h-44 bg-[#050816] rounded-lg border border-slate-900 flex items-end justify-around p-3 pt-6 relative">
                      <div className="absolute top-2 right-2 flex gap-3 text-[8.5px] uppercase font-bold text-slate-400">
                        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded bg-[#6D5DF6]"></span> Tech</span>
                        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded bg-[#A855F7]"></span> Classic</span>
                      </div>

                      {/* Bar 1 */}
                      <div className="flex flex-col items-center gap-2 w-10">
                        <div className="w-4 bg-gradient-to-t from-[#6D5DF6] to-[#8B5CF6] rounded-t-sm" style={{ height: '90px' }}></div>
                        <span className="text-[9px] text-slate-400 font-mono">Tech</span>
                      </div>
                      
                      {/* Bar 2 */}
                      <div className="flex flex-col items-center gap-2 w-10">
                        <div className="w-4 bg-gradient-to-t from-[#8B5CF6] to-[#A855F7] rounded-t-sm" style={{ height: '65px' }}></div>
                        <span className="text-[9px] text-slate-400 font-mono">C.S.</span>
                      </div>

                      {/* Bar 3 */}
                      <div className="flex flex-col items-center gap-2 w-10">
                        <div className="w-4 bg-gradient-to-t from-[#A855F7] to-[#8B5CF6] rounded-t-sm" style={{ height: '110px' }}></div>
                        <span className="text-[9px] text-slate-400 font-mono">Classics</span>
                      </div>
                    </div>
                  </div>

                  {/* Chart 3: Top Borrowed Volumes */}
                  <div className="bg-[#111936] border border-slate-800 rounded-xl p-5 space-y-4">
                    <div className="flex justify-between items-center pb-2">
                      <span className="text-xs uppercase font-extrabold tracking-wider text-white">Top Borrowed Volumes</span>
                      <span className="text-[10px] text-emerald-400 font-mono">Fidelity checkout</span>
                    </div>
                    
                    <div className="space-y-3 pt-1 text-left">
                      {state.books.slice(0, 3).map((bk, i) => {
                        const score = [85, 70, 45][i] || 30;
                        const colSpec = ['bg-[#6D5DF6]', 'bg-[#8B5CF6]', 'bg-[#A855F7]'][i] || 'bg-slate-400';
                        return (
                          <div key={bk.id} className="space-y-1">
                            <div className="flex justify-between items-center text-xs">
                              <span className="font-bold text-white truncate max-w-[140px]">{bk.title}</span>
                              <span className="text-slate-400 font-mono text-[10px]">{score}% index</span>
                            </div>
                            <div className="w-full bg-[#050816] h-2 rounded-full overflow-hidden border border-slate-900">
                              <div className={`${colSpec} h-full rounded-full`} style={{ width: `${score}%` }}></div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                </div>

                {/* Dashboard tables: Recent Requests, Inventory Alerts, Recent Returns */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  
                  {/* Recent Petitions */}
                  <div className="bg-[#111936] border border-slate-800 rounded-xl p-5 space-y-3">
                    <div className="flex justify-between items-center border-b border-slate-800 pb-2.5">
                      <span className="text-xs font-black uppercase tracking-wider text-white">Recent Petitions</span>
                      <button onClick={() => setActiveTab('requests')} className="text-[10px] text-[#6D5DF6] font-bold uppercase tracking-wider hover:underline">View All</button>
                    </div>

                    <div className="space-y-2.5">
                      {pendingRequestsList.length === 0 ? (
                        <div className="py-8 text-center text-slate-500 text-xs">Queues are completely balanced.</div>
                      ) : (
                        pendingRequestsList.slice(0, 3).map(r => {
                          const user = state.users.find(u => u.id === r.userId);
                          const book = state.books.find(b => b.id === r.bookId);
                          return (
                            <div key={r.id} className="p-3 bg-[#050816]/60 rounded-xl border border-slate-850 flex items-center justify-between text-xs">
                              <div className="min-w-0 flex-1">
                                <span className="font-bold text-white truncate block">{book?.title}</span>
                                <span className="text-[10px] text-zinc-450 block truncate">Requested by {user?.name}</span>
                              </div>
                              <span className="text-[9px] font-mono text-yellow-400 bg-yellow-950/40 px-2 py-0.5 rounded border border-yellow-800/30">PENDING</span>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>

                  {/* Inventory Stocks Alerts */}
                  <div className="bg-[#111936] border border-slate-800 rounded-xl p-5 space-y-3">
                    <div className="flex justify-between items-center border-b border-slate-800 pb-2.5">
                      <span className="text-xs font-black uppercase tracking-wider text-white">Inventory alerts</span>
                      <button onClick={() => setActiveTab('books')} className="text-[10px] text-[#6D5DF6] font-bold uppercase tracking-wider hover:underline">Shelf Manager</button>
                    </div>

                    <div className="space-y-2.5">
                      {inventoryAlertBooks.length === 0 ? (
                        <div className="py-8 text-center text-slate-500 text-xs">Shelf reserve thresholds are healthy.</div>
                      ) : (
                        inventoryAlertBooks.slice(0, 3).map(b => (
                          <div key={b.id} className="p-3 bg-red-950/10 border border-red-900/25 rounded-l text-xs flex items-center justify-between">
                            <div className="min-w-0 flex-1">
                              <span className="font-bold text-white truncate block">{b.title}</span>
                              <span className="text-[10px] text-slate-400 block">Available units: <strong className="text-red-400 font-extrabold">{b.availableCopies}</strong></span>
                            </div>
                            <span className="text-[8.5px] font-mono text-red-400 bg-red-950/50 border border-red-900/30 px-2 py-0.5 rounded">CRITICAL STOCK</span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  {/* Recent Returns */}
                  <div className="bg-[#111936] border border-slate-800 rounded-xl p-5 space-y-3">
                    <div className="flex justify-between items-center border-b border-slate-800 pb-2.5">
                      <span className="text-xs font-black uppercase tracking-wider text-white">Recent Returns</span>
                      <button onClick={() => setActiveTab('returns')} className="text-[10px] text-[#6D5DF6] font-bold uppercase tracking-wider hover:underline">Returns Desk</button>
                    </div>

                    <div className="space-y-2.5">
                      {state.returnRecords.length === 0 ? (
                        <div className="py-8 text-center text-slate-500 text-xs">No returns index filed in current session.</div>
                      ) : (
                        state.returnRecords.slice(0, 3).map(ret => {
                          const bRec = state.borrowRecords.find(x => x.id === ret.borrowRecordId);
                          const book = state.books.find(b => b.id === bRec?.bookId);
                          return (
                            <div key={ret.id} className="p-3 bg-emerald-950/10 rounded-xl border border-emerald-900/30 text-xs flex items-center justify-between">
                              <div className="min-w-0 flex-1">
                                <span className="font-bold text-white truncate block">{book?.title}</span>
                                <span className="text-[10px] text-slate-400 block">Condition: <strong className="text-emerald-400">{ret.condition}</strong></span>
                              </div>
                              <span className="text-[9.5px] font-mono text-emerald-400 bg-emerald-950/50 border border-emerald-900/30 px-2.5 py-0.5 rounded uppercase">RETURNED</span>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>

                </div>
              </motion.div>
            )}

            {/* ====================================================
                TAB 2: BOOKS list / CATALOG MANAGER
                ==================================================== */}
            {activeTab === 'books' && (
              <motion.div
                key="books"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="space-y-6"
              >
                <div className="bg-[#111936] border border-slate-800 p-6 rounded-xl flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="relative w-full sm:max-w-md text-left">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
                    <input
                      type="text"
                      className="w-full bg-[#050816] border border-slate-700 rounded-xl pl-10 pr-4 py-3 text-xs focus:outline-[#6D5DF6]"
                      placeholder="Filter title, author or ISBN code..."
                      value={inventorySearch}
                      onChange={(e) => setInventorySearch(e.target.value)}
                    />
                  </div>

                  <button
                    onClick={() => {
                      setEditingBook(null);
                      setBookTitle('');
                      setBookAuthor('');
                      setBookIsbn('');
                      setBookCategory('Technology');
                      setBookDesc('');
                      setBookPublisher('');
                      setBookYear(2026);
                      setBookCopiesCount(3);
                      setBookCover('');
                      setShowAddBookModal(true);
                    }}
                    className="flex items-center gap-2 px-5 py-3 bg-gradient-to-r from-[#6D5DF6] to-[#7C4DFF] hover:opacity-95 text-white font-extrabold text-xs uppercase tracking-wider rounded-xl transition-all cursor-pointer shadow shadow-[#6D5DF6]/20"
                  >
                    <Plus className="w-4.5 h-4.5" /> Create new book
                  </button>
                </div>

                {/* Shelf table */}
                <div className="bg-[#111936] border border-slate-800 rounded-xl p-6 shadow-md text-left">
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead>
                        <tr className="border-b border-slate-800 text-slate-400 font-extrabold pb-3 uppercase tracking-widest text-[9px]">
                          <th className="pb-3 text-left">Book details</th>
                          <th className="pb-3">ISBN Identifier</th>
                          <th className="pb-3">Genre Classification</th>
                          <th className="pb-3 text-center">Available stock</th>
                          <th className="pb-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800">
                        {state.books.filter(b => b.title.toLowerCase().includes(inventorySearch.toLowerCase()) || b.author.toLowerCase().includes(inventorySearch.toLowerCase()) || b.isbn.includes(inventorySearch)).map(b => (
                          <tr key={b.id} className="hover:bg-[#050816]/40">
                            <td className="py-4 flex items-center gap-3 min-w-[200px]">
                              <img src={b.coverUrl} className="w-8 h-11 object-cover rounded shadow" alt="" />
                              <div className="text-left min-w-0">
                                <strong className="text-xs text-white block truncate">{b.title}</strong>
                                <span className="text-[10.5px] text-zinc-400 block truncate">by {b.author}</span>
                              </div>
                            </td>

                            <td className="py-4 font-mono font-bold text-slate-205">{b.isbn}</td>
                            <td className="py-4"><span className="bg-[#6D5DF6]/10 border border-[#6D5DF6]/25 text-[#6D5DF6] px-2.5 py-0.5 rounded-full text-[10px] uppercase font-bold">{b.category}</span></td>
                            
                            <td className="py-4 text-center">
                              <span className="text-xs text-emerald-400 font-black">{b.availableCopies}</span>
                              <span className="text-[10.5px] text-zinc-400"> / {b.totalCopies} copies</span>
                            </td>

                            <td className="py-4 text-right flex justify-end gap-2.5">
                              <button
                                onClick={() => {
                                  setEditingBook(b);
                                  setBookTitle(b.title);
                                  setBookAuthor(b.author);
                                  setBookIsbn(b.isbn);
                                  setBookCategory(b.category);
                                  setBookDesc(b.description);
                                  setBookPublisher(b.publisher);
                                  setBookYear(b.publishYear);
                                  setBookCover(b.coverUrl);
                                  setShowAddBookModal(true);
                                }}
                                className="p-2.5 bg-[#050816] text-[#6D5DF6] border border-[#6D5DF6]/20 hover:border-[#6D5DF6] hover:bg-[#6D5DF6]/10 rounded-xl transition-all cursor-pointer"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => deleteBook(b.id)}
                                className="p-2.5 bg-red-950/20 text-[#EF4444] border border-red-900/30 hover:bg-[#EF4444]/10 rounded-xl transition-all cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </motion.div>
            )}

            {/* ====================================================
                TAB 3: BORROW REQUESTS approvals queue
                ==================================================== */}
            {activeTab === 'requests' && (
              <motion.div
                key="requests"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="space-y-6"
              >
                <div className="bg-[#111936] border border-slate-800 rounded-xl p-6 shadow-md text-left space-y-4">
                  <div className="flex justify-between items-center border-b border-slate-800 pb-3">
                    <h3 className="text-xs font-extrabold uppercase tracking-widest text-[#6D5DF6]">Pending Reader reservations</h3>
                    <span className="text-[10px] text-slate-400 font-mono">Dynamic clearance flow</span>
                  </div>

                  {pendingRequestsList.length === 0 ? (
                    <div className="py-16 text-center text-slate-400 text-xs bg-[#050816]/30 rounded-xl border border-slate-800">
                      No borrow petitions awaiting review. Live queues are balanced.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs text-left">
                        <thead>
                          <tr className="border-b border-slate-800 text-slate-400 font-extrabold pb-3 uppercase tracking-widest text-[9px]">
                            <th className="pb-3 text-left">Submitted reader</th>
                            <th className="pb-3">Petition Book Details</th>
                            <th className="pb-3">Filing Date</th>
                            <th className="pb-3">Filing ID</th>
                            <th className="pb-3 text-right">Approve / Reject Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-801">
                          {pendingRequestsList.map(req => {
                            const user = state.users.find(u => u.id === req.userId);
                            const book = state.books.find(b => b.id === req.bookId);
                            return (
                              <tr key={req.id} className="hover:bg-slate-750/10">
                                <td className="py-4 font-bold text-white">
                                  <span>{user?.name}</span><br />
                                  <span className="text-[10px] text-slate-400 italic">{user?.email}</span>
                                </td>
                                
                                <td className="py-4">
                                  <strong className="text-slate-200 block truncate max-w-[200px]">{book?.title}</strong>
                                  <span className="text-[10px] text-[#6D5DF6] font-mono block">ISBN: {book?.isbn}</span>
                                </td>

                                <td className="py-4 font-sans text-slate-350">{req.requestDate}</td>
                                <td className="py-4 font-mono font-bold text-slate-350">{req.id}</td>

                                <td className="py-4 text-right flex justify-end gap-2.5">
                                  <button
                                    onClick={() => {
                                      setSelectedRequestToApprove(req);
                                      setApproveCopyId('');
                                    }}
                                    className="px-3.5 py-1.5 bg-[#6D5DF6] hover:bg-[#6D5DF6]/85 text-white font-extrabold text-[10px] uppercase tracking-wider rounded-xl transition-all cursor-pointer shadow shadow-[#6D5DF6]/20"
                                  >
                                    Approve and Issue
                                  </button>
                                  <button
                                    onClick={() => {
                                      setRejectingRequest(req);
                                      setRejectionNotes('');
                                    }}
                                    className="px-3.5 py-1.5 bg-red-950/40 text-[#EF4444] hover:bg-[#EF4444]/15 border border-[#EF4444]/25 text-[10px] font-bold uppercase tracking-wider rounded-xl transition-all cursor-pointer"
                                  >
                                    Deny
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Direct Assignment control widget */}
                <div className="bg-[#111936] border border-slate-800 rounded-xl p-6 shadow-md text-left space-y-4">
                  <div className="flex justify-between items-center border-b border-slate-800 pb-3">
                    <h3 className="text-xs font-extrabold uppercase tracking-widest text-[#8B5CF6]">Direct counter layout dispatch</h3>
                    <span className="text-[9.5px] font-mono text-zinc-400">Instantly checkout books without request queues</span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    {state.books.slice(0, 4).map(bk => (
                      <div key={bk.id} className="p-4 bg-[#050816]/70 border border-[#6D5DF6]/10 rounded-xl flex items-center justify-between hover:border-[#6D5DF6] transition-all">
                        <div className="min-w-0 pr-2">
                          <strong className="text-xs text-white truncate block">{bk.title}</strong>
                          <span className="text-[9.5px] text-emerald-400 block font-bold">{bk.availableCopies} available copies</span>
                        </div>
                        <button
                          onClick={() => {
                            setAssigningBook(bk);
                            setAssignUser('');
                            setAssignCopy('');
                          }}
                          className="px-2.5 py-1.5 bg-[#7C4DFF] text-white hover:opacity-90 rounded-md text-[9.5px] font-bold uppercase tracking-wider cursor-pointer font-sans"
                        >
                          Checkout
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

              </motion.div>
            )}

            {/* ====================================================
                TAB 4: APPROVALS & RETURNS check-in desk
                ==================================================== */}
            {activeTab === 'returns' && (
              <motion.div
                key="returns"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="space-y-6"
              >
                <div className="bg-[#111936] border border-slate-800 rounded-xl p-6 shadow-md text-left space-y-4">
                  <div className="flex justify-between items-center border-b border-slate-850 pb-3">
                    <h3 className="text-xs font-extrabold uppercase tracking-widest text-emerald-400">RETURNS INSPECTION DESK</h3>
                    <span className="text-[10px] text-slate-400 font-mono">Process return unit check-ins</span>
                  </div>

                  {pastApprovalsList.filter(rec => rec.status === 'BORROWED').length === 0 ? (
                    <div className="py-16 text-center text-slate-450 text-xs bg-[#050816]/40 rounded-xl border border-slate-800">
                      No books currently in circulation out. Live ledger balance is zero.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs text-left">
                        <thead>
                          <tr className="border-b border-slate-800 text-slate-400 font-extrabold pb-3 uppercase tracking-widest text-[9px]">
                            <th className="pb-3">Borrower Student</th>
                            <th className="pb-3">Book details</th>
                            <th className="pb-3">Barcode Copy #</th>
                            <th className="pb-3">Due Deadline Date</th>
                            <th className="pb-3 text-right">Inspection Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-801">
                          {pastApprovalsList.filter(rec => rec.status === 'BORROWED').map(rec => {
                            const user = state.users.find(u => u.id === rec.userId);
                            const book = state.books.find(b => b.id === rec.bookId);
                            const copyID = rec.copyId;
                            const isOverdue = rec.dueDate < today;

                            return (
                              <tr key={rec.id} className="hover:bg-slate-750/10">
                                <td className="py-4">
                                  <strong className="text-white block">{user?.name}</strong>
                                  <span className="text-[10px] text-slate-400 block font-mono">{user?.email}</span>
                                </td>

                                <td className="py-4">
                                  <strong className="text-slate-300 block truncate max-w-[180px]">{book?.title}</strong>
                                  <span className="text-[10px] text-slate-400 block tracking-wider">ISBN: {book?.isbn}</span>
                                </td>

                                <td className="py-4 font-mono text-[#A855F7] font-bold">{copyID}</td>

                                <td className="py-4">
                                  <span className={`px-2 py-0.5 rounded font-bold font-mono text-[10px] ${
                                    isOverdue ? 'bg-red-950/40 text-red-400 border border-red-900/30' : 'bg-[#050816] text-[#6D5DF6]'
                                  }`}>
                                    {rec.dueDate} {isOverdue && '(OVERDUE)'}
                                  </span>
                                </td>

                                <td className="py-4 text-right">
                                  <button
                                    onClick={() => {
                                      setSelectedRecordToReturn(rec);
                                      setReturnResult(null);
                                    }}
                                    className="px-3.5 py-1.5 bg-[#10B981] hover:bg-emerald-500 text-slate-950 font-black text-[10px] uppercase tracking-wider rounded-xl transition-all cursor-pointer"
                                  >
                                    Accept & Return
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {/* ====================================================
                TAB 5: GRANULAR HOLDING INVENTORY TRACKER
                ==================================================== */}
            {activeTab === 'inventory' && (
              <motion.div
                key="inventory"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="space-y-6"
              >
                <div className="bg-[#111936] border border-slate-800 rounded-xl p-6 shadow-md text-left space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-slate-850 pb-3 gap-3">
                    <div>
                      <h3 className="text-xs font-extrabold uppercase tracking-widest text-[#8B5CF6]">Granular Copy unit tracking</h3>
                      <span className="text-[10px] text-zinc-400 font-mono">Inspect each dynamic barcoded copy status</span>
                    </div>
                    <div className="relative w-full sm:max-w-xs">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
                      <input
                        type="text"
                        className="w-full bg-[#050816] border border-slate-750 rounded-xl pl-9 pr-3 py-2 text-xs focus:outline-[#6D5DF6] placeholder-slate-500"
                        placeholder="Search copy barcode ID..."
                        value={copySearch}
                        onChange={(e) => setCopySearch(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="overflow-x-auto text-xs">
                    <table className="w-full text-left">
                      <thead>
                        <tr className="border-b border-slate-800 text-slate-400 font-bold pb-2 uppercase tracking-widest text-[9px]">
                          <th className="pb-3 text-left">Copy Barcode</th>
                          <th className="pb-3">Parent Book Title</th>
                          <th className="pb-3 text-center">Unit Sequence</th>
                          <th className="pb-3 text-center">Circulation status</th>
                          <th className="pb-3 text-right">Staff parameters</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-805">
                        {state.copies.filter(c => c.id.toLowerCase().includes(copySearch.toLowerCase())).map(c => {
                          const parentBook = state.books.find(b => b.id === c.bookId);
                          return (
                            <tr key={c.id} className="hover:bg-slate-750/10">
                              <td className="py-4 font-mono font-bold text-white text-[11px]">{c.id}</td>
                              <td className="py-4">
                                <strong className="text-slate-200 block truncate max-w-[220px]">{parentBook?.title}</strong>
                                <span className="text-[10px] text-slate-400 block">by {parentBook?.author}</span>
                              </td>
                              <td className="py-4 text-center font-bold text-slate-300 font-mono">#{c.copyNumber}</td>
                              <td className="py-4 text-center">
                                <span className={`px-2 py-0.5 rounded text-[9.5px] font-bold tracking-wider font-mono uppercase ${
                                  c.status === 'AVAILABLE' ? 'bg-emerald-950/40 text-emerald-400 border border-emerald-900/30' :
                                  c.status === 'BORROWED' ? 'bg-indigo-950/40 text-indigo-400 border border-indigo-900/30' :
                                  c.status === 'RESERVED' ? 'bg-yellow-950/40 text-yellow-400 border border-yellow-905/35' :
                                  'bg-red-950/40 text-red-400 border border-red-900/40'
                                }`}>
                                  {c.status}
                                </span>
                              </td>
                              <td className="py-4 text-right">
                                <button
                                  onClick={() => {
                                    setUpdatingCopyItem(c);
                                    setNewCopyStatus(c.status);
                                  }}
                                  className="px-3 py-1.5 bg-[#050816] text-[#A855F7] hover:bg-[#6D5DF6]/15 hover:text-white border border-slate-750 hover:border-[#6D5DF6] rounded-lg transition-all text-[10px] font-bold uppercase tracking-wider"
                                >
                                  Modify Status
                                </button>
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

            {/* ====================================================
                TAB 6: REGISTRY INVENTORY OF SUBSCRIBERS MEMBERS
                ==================================================== */}
            {activeTab === 'members' && (
              <motion.div
                key="members"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="space-y-6"
              >
                <div className="bg-[#111936] border border-slate-800 rounded-xl p-6 shadow-md text-left space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-slate-850 pb-3 gap-3">
                    <div>
                      <h3 className="text-xs font-extrabold uppercase tracking-widest text-[#6D5DF6]">Verified subscriber list</h3>
                      <span className="text-[10px] text-zinc-400 font-mono">Fidelity credential directory</span>
                    </div>
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2 w-full sm:w-auto">
                      <button
                        id="librarian-btn-add-member"
                        onClick={() => {
                          setEditingMember(null);
                          setMemberName('');
                          setMemberEmail('');
                          setMemberPhone('');
                          setMemberAddress('');
                          setMemberError('');
                          setShowMemberModal(true);
                        }}
                        className="flex items-center justify-center gap-1.5 px-3 py-2 text-[10.5px] uppercase font-bold text-white bg-gradient-to-r from-[#6D5DF6] to-[#7C4DFF] hover:opacity-95 rounded-xl transition-all shadow-md cursor-pointer shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add New Member
                      </button>
                      <div className="relative w-full sm:max-w-xs">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
                        <input
                          type="text"
                          className="w-full bg-[#050816] border border-slate-750 rounded-xl pl-9 pr-3 py-2 text-xs focus:outline-[#6D5DF6]"
                          placeholder="Search subscriber name / email..."
                          value={memberSearch}
                          onChange={(e) => setMemberSearch(e.target.value)}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="overflow-x-auto text-xs">
                    <table className="w-full text-left">
                      <thead>
                        <tr className="border-b border-slate-800 text-slate-400 font-bold pb-2 uppercase tracking-widest text-[9px]">
                          <th className="pb-3">Subscriber name</th>
                          <th className="pb-3">Phone Line</th>
                          <th className="pb-3">Location Address</th>
                          <th className="pb-3">Filing Date joined</th>
                          <th className="pb-3 text-center">Deadlines pending</th>
                          <th className="pb-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-805">
                        {studentMembersList.filter(u => u.name.toLowerCase().includes(memberSearch.toLowerCase()) || u.email.toLowerCase().includes(memberSearch.toLowerCase())).map(u => {
                          const outstandingFines = activeFinesList.filter(f => f.userId === u.id && f.status === 'UNPAID');
                          const hasFines = outstandingFines.length > 0;
                          return (
                            <tr key={u.id} className="hover:bg-slate-750/10">
                              <td className="py-4">
                                <strong className="text-white block">{u.name}</strong>
                                <span className="text-[10px] text-slate-400 block font-mono">{u.email}</span>
                              </td>
                              <td className="py-4 text-slate-205 font-mono">{u.phone}</td>
                              <td className="py-4 text-slate-350 truncate max-w-[180px]">{u.address}</td>
                              <td className="py-4 text-slate-400 font-mono">{u.joinedDate}</td>
                              <td className="py-4 text-center">
                                {hasFines ? (
                                  <span className="px-2 py-0.5 bg-red-950/20 text-red-400 border border-red-900/35 rounded font-mono font-bold text-[10px]">
                                    Fine Alert
                                  </span>
                                ) : (
                                  <span className="px-2 py-0.5 bg-emerald-950/20 text-emerald-400 border border-emerald-900/25 rounded font-mono font-bold text-[10px]">
                                    Clearance Pass
                                  </span>
                                )}
                              </td>
                              <td className="py-4 text-right">
                                <button
                                  id={`librarian-edit-btn-${u.id}`}
                                  onClick={() => {
                                    setEditingMember(u);
                                    setMemberName(u.name);
                                    setMemberEmail(u.email);
                                    setMemberPhone(u.phone);
                                    setMemberAddress(u.address);
                                    setMemberError('');
                                    setShowMemberModal(true);
                                  }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[10px] uppercase font-bold text-[#6D5DF6] hover:text-[#7C4DFF] bg-[#6D5DF6]/10 hover:bg-[#6D5DF6]/20 border border-[#6D5DF6]/25 hover:border-[#6D5DF6]/45 rounded-lg transition-all cursor-pointer"
                                >
                                  <Edit2 className="w-3 h-3" /> Edit
                                </button>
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

            {/* ====================================================
                TAB 7: FINES / LIABILITY SETTLE DESK
                ==================================================== */}
            {activeTab === 'fines' && (
              <motion.div
                key="fines"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="space-y-6"
              >
                {/* Manual Fine layout */}
                <div className="bg-[#111936] border border-slate-800 p-6 rounded-xl flex items-center justify-between">
                  <div className="text-left">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-white">Manual Fine issuing parameters</h3>
                    <p className="text-[11px] text-slate-400 leading-relaxed max-w-md">Issue arbitrary fines due to damaged page spill, physical unit losses, or other library policy infractions directly.</p>
                  </div>
                  <button
                    onClick={() => {
                      setFineUser('');
                      setFineBook('');
                      setFineAmt(5.00);
                      setFineReason('Spill damage maintenance');
                      setShowIssueFineModal(true);
                    }}
                    className="flex items-center gap-2 px-5 py-3 bg-gradient-to-r from-[#6D5DF6] to-[#7C4DFF] hover:opacity-95 text-white font-extrabold text-xs uppercase tracking-wider rounded-xl cursor-pointer"
                  >
                    <Plus className="w-4.5 h-4.5" /> Issue Fine
                  </button>
                </div>

                <div className="bg-[#111936] border border-slate-800 rounded-xl p-6 shadow-md text-left space-y-4">
                  <div className="border-b border-slate-850 pb-3 flex justify-between items-center">
                    <h3 className="text-xs font-extrabold uppercase tracking-widest text-white">Fine ledgers backlog</h3>
                    <span className="text-[9.5px] font-mono text-[#6D5DF6]">Active database sync</span>
                  </div>

                  {activeFinesList.length === 0 ? (
                    <div className="py-16 text-center text-slate-450 text-xs bg-[#050816]/30 border border-slate-850 rounded-xl">
                      No unpaid liabilities pending. Circulation ledgers are clear.
                    </div>
                  ) : (
                    <div className="overflow-x-auto text-xs">
                      <table className="w-full text-left">
                        <thead>
                          <tr className="border-b border-slate-800 text-slate-400 font-bold pb-2 uppercase tracking-widest text-[9px]">
                            <th className="pb-3 text-left">Liable Subscriber</th>
                            <th className="pb-3">Infraction Reason / Detail</th>
                            <th className="pb-3">Filing Date</th>
                            <th className="pb-3 text-center">Liability Amount</th>
                            <th className="pb-3 text-center">Liable Status</th>
                            <th className="pb-3 text-right">Steward Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-805">
                          {activeFinesList.map(f => {
                            const user = state.users.find(u => u.id === f.userId);
                            return (
                              <tr key={f.id} className="hover:bg-slate-750/10">
                                <td className="py-4">
                                  <strong className="text-white block">{user?.name}</strong>
                                  <span className="text-[10px] text-zinc-400 block font-mono">{user?.email}</span>
                                </td>
                                <td className="py-4 text-xs text-slate-350">{f.reason}</td>
                                <td className="py-4 text-slate-400 font-mono">{f.createdAt}</td>
                                <td className="py-4 text-center font-bold text-white font-mono">${f.amount.toFixed(2)}</td>
                                <td className="py-4 text-center">
                                  <span className={`px-2 py-0.5 rounded font-mono font-bold text-[9.5px] ${
                                    f.status === 'UNPAID' ? 'bg-red-950/40 text-red-400 border border-red-900/35' :
                                    f.status === 'PAID' ? 'bg-emerald-950/20 text-emerald-400 border border-emerald-900/25' :
                                    'bg-indigo-950/20 text-indigo-400 border border-indigo-900/25'
                                  }`}>
                                    {f.status}
                                  </span>
                                </td>
                                <td className="py-4 text-right flex justify-end gap-2 text-[10px] font-bold">
                                  {f.status === 'UNPAID' && (
                                    <button
                                      onClick={() => payFine(f.id, f.amount, 'Cash collected at counter')}
                                      className="px-3 py-1 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded uppercase tracking-wider cursor-pointer"
                                    >
                                      Settle Cash
                                    </button>
                                  )}
                                  {f.status !== 'UNPAID' && (
                                    <span className="text-slate-500 block uppercase font-bold tracking-wider py-1">ARCHIVED RECORD</span>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {/* ====================================================
                TAB 8: REPORTS & EXPORTS SUMMARY PANEL
                ==================================================== */}
            {activeTab === 'reports' && (
              <motion.div
                key="reports"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="space-y-6"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-left">
                  
                  {/* Stats card */}
                  <div className="bg-[#111936] border border-slate-800 rounded-xl p-6 space-y-4">
                    <div className="flex items-center gap-2 text-[#8B5CF6] border-b border-slate-800 pb-3">
                      <BarChart3 className="w-5 h-5 text-[#8B5CF6]" />
                      <h4 className="text-xs uppercase font-extrabold tracking-wider text-white">System Transaction metrics</h4>
                    </div>

                    <div className="space-y-3.5 text-xs">
                      <div className="flex justify-between items-center text-slate-300">
                        <span>Lending Turnaround Expiries</span>
                        <strong className="text-white font-mono">14 days cycle</strong>
                      </div>
                      <div className="flex justify-between items-center text-slate-300">
                        <span>Annual Circulation Projection</span>
                        <strong className="text-white font-mono">2,450 books</strong>
                      </div>
                      <div className="flex justify-between items-center text-slate-350">
                        <span>Staff Performance SLA Score</span>
                        <strong className="text-emerald-400 font-mono">99.85% compliant</strong>
                      </div>
                    </div>
                  </div>

                  {/* Simulated download */}
                  <div className="bg-[#111936] border border-slate-800 p-6 rounded-xl flex flex-col justify-between">
                    <div className="space-y-2">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-white">Circulation backup ledger download</h4>
                      <p className="text-xs text-slate-400 leading-relaxed font-sans">Simulate export of overall metadata structure of transactions, fines settlement logs, and subscriber directory into XLS/CSV files.</p>
                    </div>

                    <div className="pt-4">
                      <button
                        onClick={() => alert('Simulated export successful. Download finalized: library_transactions_ledger.tsv')}
                        className="inline-flex items-center gap-2 px-5 py-3 bg-gradient-to-r from-[#6D5DF6] to-[#8B5CF6] hover:scale-101 text-white font-black text-xs uppercase tracking-widest rounded-xl transition-all cursor-pointer"
                      >
                        <FileDown className="w-4 h-4 text-white" /> Download ledger TSV
                      </button>
                    </div>
                  </div>

                </div>
              </motion.div>
            )}

            {/* ====================================================
                TAB 9: NOTIFICATIONS
                ==================================================== */}
            {activeTab === 'notifications' && (
              <motion.div
                key="notifications"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="space-y-6"
              >
                <div className="bg-[#111936] border border-slate-800 rounded-xl p-6 shadow-md text-left space-y-4">
                  <div className="border-b border-slate-850 pb-3 flex justify-between items-center">
                    <h3 className="text-xs font-extrabold uppercase tracking-widest text-[#8B5CF6]">STAFF BULLETINS & Clearance logs</h3>
                    <span className="text-[10px] text-zinc-400 font-mono">Security trail alerts</span>
                  </div>

                  <div className="space-y-3.5 text-xs text-left">
                    <div className="p-4 bg-[#050816]/60 rounded-xl border border-[#6D5DF6]/15 flex items-start gap-3">
                      <Sparkles className="w-5 h-5 text-[#6D5DF6] shrink-0 mt-0.5 animate-pulse" />
                      <div>
                        <strong className="text-white block font-bold">Automatic Database syncing (LocalStorage)</strong>
                        <span className="text-[11px] text-slate-400 block mt-1 leading-relaxed">The system is operating securely as client-side persistent storage. Modifications made across User Portal, Librarian Portal and Admin Portal will propagate dynamically instantly.</span>
                      </div>
                    </div>

                    <div className="p-4 bg-[#050816]/60 rounded-xl border border-[#8B5CF6]/15 flex items-start gap-3">
                      <Info className="w-5 h-5 text-[#8B5CF6] shrink-0 mt-0.5" />
                      <div>
                        <strong className="text-white block font-bold">Annual Inventory Auditing cycle finalized</strong>
                        <span className="text-[11px] text-slate-400 block mt-1 leading-relaxed">Physical holdings barcode verification is complete. System logs declare overall damage registers at less than 1.5% against gross volumes of 45 books.</span>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

          </AnimatePresence>
        </main>

        {/* Footer */}
        <footer className="h-14 border-t border-[#6D5DF6]/15 bg-[#111936] text-[10px] tracking-wider text-slate-400 flex items-center justify-between px-6 shrink-0">
          <span>&copy; {new Date().getFullYear()} Smart Library Systems Incorporated.</span>
          <div className="flex items-center gap-4 text-slate-400 font-mono">
            <span>DATABASE: LOCAL</span>
            <span>VESSEL: LIVE SECURITY SHA-256</span>
          </div>
        </footer>

      </div>

      {/* ====================================================
          MODAL CONTEXT OVERLAYS (STYLISH INTEGRATION CONTEXT)
          ==================================================== */}

      {/* 1. Pick-up approval Modal */}
      {selectedRequestToApprove && (() => {
        const copies = state.copies.filter(c => c.bookId === selectedRequestToApprove.bookId && c.status === 'AVAILABLE');
        return (
          <div className="fixed inset-0 bg-[#050816]/80 backdrop-blur-sm flex items-center justify-center p-4 z-55">
            <div className="bg-[#111936] border border-[#6D5DF6]/35 shadow-2xl rounded-2xl w-full max-w-lg p-6 space-y-4 text-left relative">
              
              <div className="flex justify-between items-center border-b border-slate-800 pb-2">
                <strong className="text-white text-xs uppercase tracking-wider font-black">Approve Borrow dispatch</strong>
                <button onClick={() => setSelectedRequestToApprove(null)} className="text-slate-400 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleApprovalSubmit} className="space-y-4 text-xs">
                <p className="text-[11px] text-zinc-300">Choose an available physical copy unit of the book, configure due calendar limitations, and register approval catalog notes.</p>
                
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-350 mb-1">Pick up copy unit ID</label>
                  {copies.length === 0 ? (
                    <div className="p-3 bg-red-950/20 text-[#EF4444] border border-red-900/30 rounded-xl font-bold">
                      Error: No copy units currently cataloged as AVAILABLE on the shelf.
                    </div>
                  ) : (
                    <select
                      required
                      className="w-full bg-[#050816] rounded-xl border border-slate-755 p-2.5 text-xs text-white"
                      value={approveCopyId}
                      onChange={(e) => setApproveCopyId(e.target.value)}
                    >
                      <option value="">-- Choose item copy unit barcode --</option>
                      {copies.map(cp => (
                        <option key={cp.id} value={cp.id}>Copy #{cp.copyNumber} (Barcode: {cp.id})</option>
                      ))}
                    </select>
                  )}
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-350 mb-1">Due deadline Calendar date</label>
                  <input
                    type="date"
                    required
                    className="w-full bg-[#050816] rounded-xl border border-slate-755 p-2.5 text-xs font-mono text-white"
                    value={approvalDueDate}
                    onChange={(e) => setApprovalDueDate(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-350 mb-1">Custom dispatch notes</label>
                  <input
                    type="text"
                    className="w-full bg-[#050816] rounded-xl border border-slate-755 p-2.5 text-xs text-white"
                    value={approvalNotes}
                    onChange={(e) => setApprovalNotes(e.target.value)}
                  />
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={!approveCopyId}
                    className="w-full bg-gradient-to-r from-[#6D5DF6] to-[#7C4DFF] hover:opacity-95 text-white font-black uppercase tracking-wider py-3 rounded-xl block text-center cursor-pointer"
                  >
                    Confirm and issue pick up authorization
                  </button>
                </div>
              </form>

            </div>
          </div>
        );
      })()}

      {/* 2. Rejection Modal */}
      {rejectingRequest && (
        <div className="fixed inset-0 bg-[#050816]/80 backdrop-blur-sm flex items-center justify-center p-4 z-55">
          <div className="bg-[#111936] border border-slate-805 shadow-2xl rounded-2xl w-full max-w-md p-6 space-y-4 text-left">
            <div className="flex justify-between items-center border-b border-slate-800 pb-2">
              <strong className="text-white text-xs uppercase font-extrabold text-[#EF4444]">Deny Borrow requested clearance</strong>
              <button onClick={() => setRejectingRequest(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRejectionSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-350 mb-1">Reason for request denial</label>
                <textarea
                  required
                  rows={3}
                  className="w-full bg-[#050816] rounded-xl border border-slate-755 p-2.5 text-xs text-white focus:outline-[#6D5DF6]"
                  placeholder="Specify rejection detail notes..."
                  value={rejectionNotes}
                  onChange={(e) => setRejectionNotes(e.target.value)}
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  className="w-full bg-[#EF4444] hover:bg-[#EF4445]/90 text-white font-bold uppercase tracking-wider py-3 rounded-xl cursor-pointer"
                >
                  Decline petition and flag member alert
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 3. Direct Counter assign Modal */}
      {assigningBook && (() => {
        const availableCopies = state.copies.filter(c => c.bookId === assigningBook.id && c.status === 'AVAILABLE');
        return (
          <div className="fixed inset-0 bg-[#050816]/80 backdrop-blur-sm flex items-center justify-center p-4 z-55">
            <div className="bg-[#111936] border border-[#6D5DF6]/35 shadow-2xl rounded-2xl w-full max-w-md p-6 space-y-4 text-left">
              <div className="flex justify-between items-center border-b border-slate-800 pb-2">
                <strong className="text-xs uppercase tracking-wider font-extrabold text-white font-sans">Direct counter assignment desk</strong>
                <button onClick={() => setAssigningBook(null)} className="text-slate-400 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleDirectAssignSubmit} className="space-y-4 text-xs">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block font-mono">Identified book</span>
                  <strong className="text-white text-sm block mt-0.5">{assigningBook.title}</strong>
                  <span className="text-slate-450 block font-mono text-[9.5px]">ISBN: {assigningBook.isbn}</span>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-300 mb-1">Borrower student member</label>
                  <select
                    required
                    className="w-full bg-[#050816] border border-slate-750 rounded-xl p-2.5 text-xs text-white"
                    value={assignUser}
                    onChange={(e) => setAssignUser(e.target.value)}
                  >
                    <option value="">-- Choose member account --</option>
                    {studentMembersList.map(u => (
                      <option key={u.id} value={u.id}>{u.name} ({u.email})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-300 mb-1 font-mono">Pick up copy unit barcode</label>
                  {availableCopies.length === 0 ? (
                    <div className="p-3 bg-red-950/25 text-[#EF4444] border border-red-900/30 rounded-xl font-bold">
                      Error: No copies on shelves currently.
                    </div>
                  ) : (
                    <select
                      required
                      className="w-full bg-[#050816] border border-slate-750 rounded-xl p-2.5 text-xs text-white"
                      value={assignCopy}
                      onChange={(e) => setAssignCopy(e.target.value)}
                    >
                      <option value="">-- Choose copy unit --</option>
                      {availableCopies.map(cp => (
                        <option key={cp.id} value={cp.id}>Copy #{cp.copyNumber} (Barcode ID: {cp.id})</option>
                      ))}
                    </select>
                  )}
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-300 mb-1">Due deadline Calendar date</label>
                  <input
                    type="date"
                    required
                    className="w-full bg-[#050816] border border-slate-750 rounded-xl p-2.5 text-xs text-white font-mono"
                    value={assignDueDate}
                    onChange={(e) => setAssignDueDate(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-300 mb-1">Steward dispatch notes</label>
                  <input
                    type="text"
                    className="w-full bg-[#050816] border border-slate-750 rounded-xl p-2.5 text-xs text-white"
                    value={assignNotes}
                    onChange={(e) => setAssignNotes(e.target.value)}
                  />
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={!assignUser || !assignCopy}
                    className="w-full bg-gradient-to-r from-[#6D5DF6] to-[#7C4DFF] hover:opacity-95 text-white font-black uppercase tracking-wider py-3 rounded-xl block text-center cursor-pointer"
                  >
                    Disburse and checkout book
                  </button>
                </div>
              </form>
            </div>
          </div>
        );
      })()}

      {/* 4. Book Returns check-in inspect Modal */}
      {selectedRecordToReturn && (() => {
        const parentBook = state.books.find(b => b.id === selectedRecordToReturn.bookId);
        const borrower = state.users.find(u => u.id === selectedRecordToReturn.userId);
        return (
          <div className="fixed inset-0 bg-[#050816]/80 backdrop-blur-sm flex items-center justify-center p-4 z-55">
            <div className="bg-[#111936] border border-slate-800 shadow-2xl rounded-2xl w-full max-w-md p-6 space-y-4 text-left">
              <div className="flex justify-between items-center border-b border-slate-800 pb-2">
                <strong className="text-white text-xs uppercase font-extrabold flex items-center gap-1">
                  <CornerDownLeft className="w-4 h-4 text-emerald-400" />
                  Return check-in inspect Desk
                </strong>
                <button onClick={() => setSelectedRecordToReturn(null)} className="text-slate-400 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {!returnResult ? (
                <form onSubmit={handleReturnSubmit} className="space-y-4 text-xs font-sans">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Unit specifications</span>
                    <strong className="text-white block mt-0.5">{parentBook?.title}</strong>
                    <span className="text-slate-450 text-[10px] block truncate">Issued to subscriber: <strong className="text-white font-serif">{borrower?.name}</strong></span>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-350 mb-1">Check-in calendar date</label>
                    <input
                      type="date"
                      required
                      className="w-full bg-[#050816] rounded-xl border border-slate-750 p-2.5 text-xs text-white font-mono"
                      value={returnDate}
                      onChange={e => setReturnDate(e.target.value)}
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-350 mb-1">Unit physical condition</label>
                    <select
                      className="w-full bg-[#050816] rounded-xl border border-slate-700 p-2.5 text-xs text-white"
                      value={returnCondition}
                      onChange={e => setReturnCondition(e.target.value as BookCondition)}
                    >
                      <option value="GOOD">GOOD (No spine wear, pristine pages)</option>
                      <option value="DAMAGED">DAMAGED (Pages stained, torn cover, needs repair)</option>
                      <option value="LOST">LOST / NOT RECOVERED</option>
                    </select>
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black uppercase tracking-wider py-3 rounded-xl block text-center cursor-pointer"
                    >
                      Process Return check-in
                    </button>
                  </div>
                </form>
              ) : (
                <div className="text-center py-6 space-y-4 font-sans text-xs">
                  <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto animate-bounce animate-pulse" />
                  <strong className="text-white text-sm block uppercase font-black">Check-in filed successfully!</strong>
                  
                  <div className="bg-[#050816] border border-slate-800 p-4 rounded-xl text-left space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-slate-400">Overdue Days delay:</span>
                      <strong className={`font-mono ${returnResult.overdueDays > 0 ? 'text-red-400 font-extrabold' : 'text-emerald-400'}`}>
                        {returnResult.overdueDays} days
                      </strong>
                    </div>
                    <div className="flex justify-between items-center border-t border-slate-800 pt-2">
                      <span className="text-slate-400">Computed Overdue Fine:</span>
                      <strong className="text-white font-mono">${returnResult.fineAmount.toFixed(2)} USD</strong>
                    </div>
                  </div>

                  <p className="text-[10px] text-zinc-400 uppercase tracking-widest pt-2">Vessel stocks updated instantly</p>
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* 5. Manual Fine issuance Modal */}
      {showIssueFineModal && (
        <div className="fixed inset-0 bg-[#050816]/85 backdrop-blur-sm flex items-center justify-center p-4 z-55">
          <div className="bg-[#111936] border border-[#6D5DF6]/35 shadow-2xl rounded-2xl w-full max-w-md p-6 space-y-4 text-left">
            <div className="flex justify-between items-center border-b border-slate-800 pb-2">
              <strong className="text-xs uppercase tracking-wider font-extrabold text-white">Manual incident incident Fine dispatch</strong>
              <button onClick={() => setShowIssueFineModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleIssueFineSubmit} className="space-y-4 text-xs font-sans">
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-300 mb-1">Target subscriber member</label>
                <select
                  required
                  className="w-full bg-[#050816] border border-slate-700 rounded-xl p-2.5 text-xs text-white"
                  value={fineUser}
                  onChange={e => setFineUser(e.target.value)}
                >
                  <option value="">-- Choose student member --</option>
                  {studentMembersList.map(u => (
                    <option key={u.id} value={u.id}>{u.name} ({u.email})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-300 mb-1 text-[#6D5DF6]">Associated book units (Optional)</label>
                <select
                  className="w-full bg-[#050816] border border-slate-700 rounded-xl p-2.5 text-xs text-white"
                  value={fineBook}
                  onChange={e => setFineBook(e.target.value)}
                >
                  <option value="">-- General incident fine (No specific book link) --</option>
                  {state.books.map(b => (
                    <option key={b.id} value={b.id}>{b.title} (ISBN: {b.isbn})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-300 mb-1">Infraction Fine Amount ($)</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  min="0.50"
                  className="w-full bg-[#050816] border border-slate-700 rounded-xl p-2.5 text-xs font-mono text-white focus:outline-[#6D5DF6]"
                  value={fineAmt}
                  onChange={e => setFineAmt(parseFloat(e.target.value))}
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-300 mb-1">Reason for Infraction</label>
                <input
                  type="text"
                  required
                  className="w-full bg-[#050816] border border-slate-700 rounded-xl p-2.5 text-xs text-white focus:outline-[#6D5DF6]"
                  value={fineReason}
                  onChange={e => setFineReason(e.target.value)}
                  placeholder="e.g. Spine wear, page markings spill"
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  className="w-full bg-gradient-to-r from-[#6D5DF6] to-[#7C4DFF] text-white font-extrabold uppercase py-3 rounded-xl text-center cursor-pointer shadow shadow-[#6D5DF6]/20"
                >
                  File Incident Invoice fine
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 6. Update copy status Modal */}
      {updatingCopyItem && (
        <div className="fixed inset-0 bg-[#050816]/85 backdrop-blur-sm flex items-center justify-center p-4 z-55">
          <div className="bg-[#111936] border border-slate-800 shadow-2xl rounded-2xl w-full max-w-md p-6 space-y-4 text-left">
            <div className="flex justify-between items-center border-b border-slate-800 pb-2">
              <strong className="text-xs uppercase tracking-wider font-extrabold text-white">Modify physical unit status</strong>
              <button onClick={() => setUpdatingCopyItem(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCopyStatusSubmit} className="space-y-4 text-xs font-sans">
              <div>
                <span className="text-[10px] text-slate-400 block font-mono">Barcode ID:</span>
                <strong className="text-white font-mono text-sm block">{updatingCopyItem.id}</strong>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-300 mb-1">Pick status parameter</label>
                <select
                  required
                  className="w-full bg-[#050816] border border-slate-700 rounded-xl p-2.5 text-xs text-white"
                  value={newCopyStatus}
                  onChange={e => setNewCopyStatus(e.target.value as BookCopyStatus)}
                >
                  <option value="AVAILABLE">AVAILABLE (Prisinte on shelves)</option>
                  <option value="BORROWED">BORROWED (Active circulation out)</option>
                  <option value="RESERVED">RESERVED (Locked for clearances queues)</option>
                  <option value="DAMAGED">DAMAGED (Locked for repair, ineligible)</option>
                  <option value="LOST">LOST (Archived as lost item)</option>
                </select>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  className="w-full bg-gradient-to-r from-[#6D5DF6] to-[#8B5CF6] text-white font-extrabold uppercase py-3 rounded-xl block text-center cursor-pointer"
                >
                  Commit Status Parameter change
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 7. Create/Edit Book Modal */}
      {showAddBookModal && (
        <div className="fixed inset-0 bg-[#050816]/85 backdrop-blur-sm flex items-center justify-center p-4 z-55 overflow-y-auto">
          <div className="bg-[#111936] border border-[#6D5DF6]/30 shadow-2xl rounded-2xl w-full max-w-lg p-6 space-y-4 text-left my-8">
            
            <div className="flex justify-between items-center border-b border-slate-800 pb-2">
              <strong className="text-white text-xs uppercase tracking-wider font-extrabold text-[#6D5DF6]">
                {editingBook ? 'Edit book metadata parameters' : 'Create new textbook catalog record'}
              </strong>
              <button onClick={() => setShowAddBookModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleBookSubmit} className="space-y-4 text-xs font-sans">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-300 mb-1">Volume Title (*)</label>
                  <input
                    type="text"
                    required
                    className="w-full bg-[#050816] border border-slate-700 rounded-xl p-2.5 text-xs text-white focus:outline-[#6D5DF6]"
                    value={bookTitle}
                    onChange={e => setBookTitle(e.target.value)}
                    placeholder="e.g. Introduction to Algorithms"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-300 mb-1">Primary Author Name (*)</label>
                  <input
                    type="text"
                    required
                    className="w-full bg-[#050816] border border-slate-700 rounded-xl p-2.5 text-xs text-white focus:outline-[#6D5DF6]"
                    value={bookAuthor}
                    onChange={e => setBookAuthor(e.target.value)}
                    placeholder="e.g. Thomas H. Cormen"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-300 mb-1">ISBN Barcode Code (*)</label>
                  <input
                    type="text"
                    required
                    className="w-full bg-[#050816] border border-slate-700 rounded-xl p-2.5 text-xs font-mono text-white focus:outline-[#6D5DF6]"
                    value={bookIsbn}
                    onChange={e => setBookIsbn(e.target.value)}
                    placeholder="9780262033848"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-300 mb-1">Book classification</label>
                  <select
                    className="w-full bg-[#050816] border border-slate-700 rounded-xl p-2.5 text-xs text-white focus:outline-none"
                    value={bookCategory}
                    onChange={e => setBookCategory(e.target.value)}
                  >
                    <option value="Technology">Technology</option>
                    <option value="Computer Science">Computer Science</option>
                    <option value="Classics">Classics</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-300 mb-1">Publisher</label>
                  <input
                    type="text"
                    className="w-full bg-[#050816] border border-slate-700 rounded-xl p-2.5 text-xs text-white"
                    value={bookPublisher}
                    onChange={e => setBookPublisher(e.target.value)}
                    placeholder="e.g. MIT Press"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-300 mb-1">Publish Year</label>
                  <input
                    type="number"
                    className="w-full bg-[#050816] border border-slate-700 rounded-xl p-2.5 text-xs text-white"
                    value={bookYear}
                    onChange={e => setBookYear(parseInt(e.target.value) || 2026)}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-300 mb-1">Total physical copies (*)</label>
                  <input
                    type="number"
                    disabled={!!editingBook}
                    required
                    min="1"
                    max="10"
                    className="w-full bg-[#050816] border border-slate-700 rounded-xl p-2.5 text-xs text-white disabled:opacity-50"
                    value={bookCopiesCount}
                    onChange={e => setBookCopiesCount(parseInt(e.target.value) || 1)}
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-300 mb-1">Descriptive overview</label>
                <textarea
                  rows={3}
                  className="w-full bg-[#050816] border border-slate-700 rounded-xl p-2.5 text-xs text-white"
                  value={bookDesc}
                  onChange={e => setBookDesc(e.target.value)}
                  placeholder="Enter book synopsis details..."
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-300 mb-1">Cover Illustration Image URL (Optional)</label>
                <input
                  type="url"
                  className="w-full bg-[#050816] border border-slate-700 rounded-xl p-2.5 text-xs text-white"
                  value={bookCover}
                  onChange={e => setBookCover(e.target.value)}
                  placeholder="https://..."
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  className="w-full bg-gradient-to-r from-[#6D5DF6] to-[#7C4DFF] hover:opacity-95 text-white font-extrabold uppercase py-3 rounded-xl text-center cursor-pointer shadow shadow-[#6D5DF6]/20"
                >
                  {editingBook ? 'Commit Metadata changes' : 'Add book to Active circulation'}
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

      {/* Member Management Modal */}
      {showMemberModal && (
        <div className="fixed inset-0 bg-[#050816]/85 backdrop-blur-sm flex items-center justify-center p-4 z-55">
          <div className="bg-[#111936] border border-[#6D5DF6]/35 shadow-2xl rounded-2xl w-full max-w-md p-6 space-y-4 text-left">
            <div className="flex justify-between items-center border-b border-slate-800 pb-2">
              <strong className="text-xs uppercase tracking-wider font-extrabold text-white">
                {editingMember ? 'Edit subscriber profile' : 'Add new reader member'}
              </strong>
              <button 
                id="librarian-btn-close-member-modal"
                onClick={() => {
                  setShowMemberModal(false);
                  setEditingMember(null);
                }} 
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {memberError && (
              <div className="p-3 bg-red-950/40 border border-red-900/40 rounded-xl text-[11px] text-red-400">
                {memberError}
              </div>
            )}

            <form onSubmit={handleMemberSubmit} className="space-y-4 text-xs font-sans">
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-300 mb-1">Full Name (*)</label>
                <input
                  id="member-input-name"
                  type="text"
                  required
                  className="w-full bg-[#050816] border border-slate-700 rounded-xl p-2.5 text-xs text-white focus:outline-[#6D5DF6]"
                  value={memberName}
                  onChange={e => setMemberName(e.target.value)}
                  placeholder="e.g. John Doe"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-300 mb-1">Email Address (*)</label>
                <input
                  id="member-input-email"
                  type="email"
                  required
                  disabled={!!editingMember}
                  className="w-full bg-[#050816] border border-slate-700 rounded-xl p-2.5 text-xs text-white disabled:opacity-50 disabled:cursor-not-allowed focus:outline-[#6D5DF6]"
                  value={memberEmail}
                  onChange={e => setMemberEmail(e.target.value)}
                  placeholder="e.g. johndoe@example.com"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-300 mb-1">Phone Line</label>
                <input
                  id="member-input-phone"
                  type="text"
                  className="w-full bg-[#050816] border border-slate-700 rounded-xl p-2.5 text-xs text-white focus:outline-[#6D5DF6]"
                  value={memberPhone}
                  onChange={e => setMemberPhone(e.target.value)}
                  placeholder="e.g. +1 (555) 0192"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-300 mb-1">Location Address</label>
                <input
                  id="member-input-address"
                  type="text"
                  className="w-full bg-[#050816] border border-slate-705 rounded-xl p-2.5 text-xs text-white focus:outline-[#6D5DF6]"
                  value={memberAddress}
                  onChange={e => setMemberAddress(e.target.value)}
                  placeholder="e.g. 123 Science Dr, Cambridge"
                />
              </div>

              <div className="pt-2">
                <button
                  id="member-btn-submit"
                  type="submit"
                  className="w-full bg-gradient-to-r from-[#6D5DF6] to-[#7C4DFF] hover:opacity-95 text-white font-extrabold uppercase py-3 rounded-xl text-center cursor-pointer shadow shadow-[#6D5DF6]/20"
                >
                  {editingMember ? 'Save Changes' : 'Register Member'}
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

    </div>
  );
};
