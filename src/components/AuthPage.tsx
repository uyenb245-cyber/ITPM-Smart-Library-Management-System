/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useDatabase } from '../context/DatabaseContext';
import { BookOpen, Shield, User, Key, ArrowLeft, Mail, Phone, MapPin, Sparkles } from 'lucide-react';

interface AuthPageProps {
  onBackToLanding: () => void;
  initialMode?: 'login' | 'register';
}

export const AuthPage: React.FC<AuthPageProps> = ({ onBackToLanding, initialMode = 'login' }) => {
  const { login, register, state } = useDatabase();
  const [isRegisterMode, setIsRegisterMode] = useState(initialMode === 'register');
  
  // Login fields
  const [loginEmail, setLoginEmail] = useState('');
  
  // Register fields
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regAddress, setRegAddress] = useState('');

  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const showNotification = (type: 'success' | 'error', message: string) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 5000);
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginEmail) {
      showNotification('error', 'Please enter your email address.');
      return;
    }

    const success = login(loginEmail);
    if (success) {
      showNotification('success', 'Logged in successfully! Redirecting...');
      const dbUser = state.users.find(u => u.email.toLowerCase() === loginEmail.trim().toLowerCase());
      setTimeout(() => {
        if (dbUser) {
          if (dbUser.role === 'ADMIN') {
            window.location.hash = '#/admin/dashboard';
          } else if (dbUser.role === 'LIBRARIAN') {
            window.location.hash = '#/librarian/dashboard';
          } else {
            window.location.hash = '#/user/dashboard';
          }
        }
      }, 700);
    } else {
      showNotification('error', 'Authentication failed. Please verify your email.');
    }
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!regName || !regEmail || !regPhone || !regAddress) {
      showNotification('error', 'All registration fields are strictly required.');
      return;
    }

    const success = register(regName, regEmail, regAddress, regPhone);
    if (success) {
      showNotification('success', 'Account registered successfully! Welcome.');
      setTimeout(() => {
        window.location.hash = '#/user/dashboard';
      }, 700);
    } else {
      showNotification('error', 'Email address is already in use by another member.');
    }
  };

  const selectQuickAccess = (email: string) => {
    const success = login(email);
    if (success) {
      showNotification('success', `Identified successfully as ${email}!`);
      const dbUser = state.users.find(u => u.email.toLowerCase() === email.trim().toLowerCase());
      setTimeout(() => {
        if (dbUser) {
          if (dbUser.role === 'ADMIN') {
            window.location.hash = '#/admin/dashboard';
          } else if (dbUser.role === 'LIBRARIAN') {
            window.location.hash = '#/librarian/dashboard';
          } else {
            window.location.hash = '#/user/dashboard';
          }
        }
      }, 700);
    } else {
      showNotification('error', 'Could not access the requested identity.');
    }
  };

  return (
    <div id="auth-page-root" className="min-h-screen bg-[#050816] flex flex-col justify-center py-16 px-4 sm:px-6 lg:px-8 selection:bg-[#6D5DF6] selection:text-white antialiased text-white relative overflow-hidden">
      
      {/* Visual background lights for next-generation glow */}
      <div className="absolute -top-40 -left-40 w-96 h-96 rounded-full bg-[#6D5DF6]/10 blur-[100px] pointer-events-none"></div>
      <div className="absolute -bottom-40 -right-40 w-96 h-96 rounded-full bg-[#7C4DFF]/10 blur-[100px] pointer-events-none"></div>

      {/* Back to Home Button */}
      <div className="absolute top-6 left-6 z-10">
        <button
          id="btn-back-to-landing"
          onClick={onBackToLanding}
          className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] hover:text-[#6D5DF6] transition-all bg-[#111936] hover:bg-[#111936]/80 text-[#F5F2ED] px-5 py-2.5 rounded-xl border border-[#6D5DF6]/10 shadow-lg cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 text-[#6D5DF6]" />
          Back to Catalog
        </button>
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center z-10">
        <div className="flex justify-center mb-5">
          <div className="w-12 h-12 bg-[#111936] rounded-xl flex items-center justify-center border border-[#6D5DF6]/30 shadow-md shadow-[#6D5DF6]/15">
            <BookOpen className="w-6 h-6 text-[#6D5DF6]" />
          </div>
        </div>
        
        <h2 className="text-3xl font-extrabold tracking-tight text-white uppercase">
          {isRegisterMode ? 'CREATE PROFILE' : 'PORTAL SIGN IN'}
        </h2>
        
        <p className="mt-2 text-xs text-slate-400 uppercase tracking-widest">
          Or{' '}
          <button
            id="btn-toggle-auth-mode"
            onClick={() => {
              setIsRegisterMode(!isRegisterMode);
              setNotification(null);
            }}
            className="font-bold text-[#6D5DF6] hover:text-[#7C4DFF] hover:underline underline-offset-4 transition-all cursor-pointer"
          >
            {isRegisterMode ? 'sign in to existing account' : 'register as a client member'}
          </button>
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md z-10">
        <div className="bg-[#111936] py-8 px-6 shadow-2xl rounded-2xl border border-[#6D5DF6]/20 sm:px-10 space-y-6">
          
          {notification && (
            <div
              id="auth-notification-banner"
              className={`p-3.5 rounded-xl text-xs font-medium ${
                notification.type === 'success'
                  ? 'bg-[#10B981]/10 text-[#10B981] border border-[#10B981]/30'
                  : 'bg-[#EF4444]/10 text-[#EF4444] border border-[#EF4444]/30'
              }`}
            >
              {notification.message}
            </div>
          )}

          {isRegisterMode ? (
            /* Register Form */
            <form onSubmit={handleRegisterSubmit} className="space-y-4 text-xs text-left">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                  Full Name
                </label>
                <div className="relative rounded-md shadow-inner">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                    <User className="h-4 w-4" />
                  </div>
                  <input
                    id="input-reg-name"
                    type="text"
                    required
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="Jane Doe"
                    className="block w-full pl-10 pr-3 py-3 border border-slate-700 bg-[#050816]/50 rounded-xl focus:outline-none focus:border-[#6D5DF6] focus:ring-1 focus:ring-[#6D5DF6] text-white transition-all text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                  Email Address
                </label>
                <div className="relative rounded-md shadow-inner">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                    <Mail className="h-4 w-4" />
                  </div>
                  <input
                    id="input-reg-email"
                    type="email"
                    required
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="jane.doe@example.com"
                    className="block w-full pl-10 pr-3 py-3 border border-slate-700 bg-[#050816]/50 rounded-xl focus:outline-none focus:border-[#6D5DF6] focus:ring-1 focus:ring-[#6D5DF6] text-white transition-all text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                  Phone Number
                </label>
                <div className="relative rounded-md shadow-inner">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                    <Phone className="h-4 w-4" />
                  </div>
                  <input
                    id="input-reg-phone"
                    type="tel"
                    required
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    placeholder="+1 (555) 123-4567"
                    className="block w-full pl-10 pr-3 py-3 border border-slate-700 bg-[#050816]/50 rounded-xl focus:outline-none focus:border-[#6D5DF6] focus:ring-1 focus:ring-[#6D5DF6] text-white transition-all text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                  Physical Location Address
                </label>
                <div className="relative rounded-md shadow-inner">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                    <MapPin className="h-4 w-4" />
                  </div>
                  <input
                    id="input-reg-address"
                    type="text"
                    required
                    value={regAddress}
                    onChange={(e) => setRegAddress(e.target.value)}
                    placeholder="742 Evergreen Terr, Springfield"
                    className="block w-full pl-10 pr-3 py-3 border border-slate-700 bg-[#050816]/50 rounded-xl focus:outline-none focus:border-[#6D5DF6] focus:ring-1 focus:ring-[#6D5DF6] text-white transition-all text-xs"
                  />
                </div>
              </div>

              <div className="pt-2">
                <button
                  id="btn-submit-register"
                  type="submit"
                  className="w-full flex justify-center py-3 px-4 rounded-xl text-xs font-bold uppercase tracking-[0.15em] text-white bg-gradient-to-r from-[#6D5DF6] to-[#7C4DFF] hover:from-[#7C4DFF] hover:to-[#6D5DF6] transition-all cursor-pointer shadow-lg shadow-[#6D5DF6]/20 hover:scale-[1.01]"
                >
                  Create Member Account
                </button>
              </div>
            </form>
          ) : (
            /* Login Form */
            <form onSubmit={handleLoginSubmit} className="space-y-4 text-xs text-left">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                  Registered Email Address
                </label>
                <div className="relative rounded-md shadow-inner">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                    <Mail className="h-4 w-4" />
                  </div>
                  <input
                    id="input-login-email"
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="Enter email e.g. admin@library.com"
                    className="block w-full pl-10 pr-3 py-3 border border-slate-700 bg-[#050816]/50 rounded-xl focus:outline-none focus:border-[#6D5DF6] focus:ring-1 focus:ring-[#6D5DF6] text-white transition-all text-xs"
                  />
                </div>
              </div>

              <p className="text-[10px] leading-relaxed text-slate-400 font-sans">
                Automatic authentication bypasses active code criteria. No password required for student credentials. Stored identities will be restored instantly.
              </p>

              <div className="pt-2">
                <button
                  id="btn-submit-login"
                  type="submit"
                  className="w-full flex justify-center py-3 px-4 rounded-xl text-xs font-bold uppercase tracking-[0.15em] text-white bg-gradient-to-r from-[#6D5DF6] to-[#7C4DFF] hover:from-[#7C4DFF] hover:to-[#6D5DF6] transition-all cursor-pointer shadow-lg shadow-[#6D5DF6]/20 hover:scale-[1.01]"
                >
                  Sign In
                </button>
              </div>
            </form>
          )}

          {/* Quick Access panel with nice futuristic glow */}
          <div className="mt-8 border-t border-slate-700/50 pt-6">
            <span className="block text-[10px] font-bold text-slate-400 tracking-[0.15em] uppercase mb-4 text-center flex items-center justify-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#6D5DF6] animate-pulse" />
              SELECT ONE-CLICK IDENTITY
            </span>
            <div className="grid grid-cols-1 gap-2.5">
              <button
                id="btn-quick-admin"
                onClick={() => selectQuickAccess('admin@library.com')}
                className="w-full flex items-center justify-between px-4 py-3 border border-[#6D5DF6]/10 rounded-xl text-[10px] font-bold uppercase tracking-wider text-slate-200 bg-[#050816]/60 hover:bg-[#6D5DF6]/10 hover:border-[#6D5DF6]/45 transition-all cursor-pointer active:scale-95 text-left"
              >
                <span className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#EF4444]"></span>
                  <span className="font-extrabold text-white">Sarah Jenkins</span> (Admin)
                </span>
                <span className="text-slate-400 font-mono text-[9px] lowercase">admin@library.com</span>
              </button>

              <button
                id="btn-quick-librarian"
                onClick={() => selectQuickAccess('librarian@library.com')}
                className="w-full flex items-center justify-between px-4 py-3 border border-[#6D5DF6]/10 rounded-xl text-[10px] font-bold uppercase tracking-wider text-slate-200 bg-[#050816]/60 hover:bg-[#6D5DF6]/10 hover:border-[#6D5DF6]/45 transition-all cursor-pointer active:scale-95 text-left"
              >
                <span className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#F59E0B]"></span>
                  <span className="font-extrabold text-white">Robert Carter</span> (Librarian)
                </span>
                <span className="text-slate-400 font-mono text-[9px] lowercase">librarian@library.com</span>
              </button>

              <button
                id="btn-quick-user"
                onClick={() => selectQuickAccess('birtko5@gmail.com')}
                className="w-full flex items-center justify-between px-4 py-3 border border-[#6D5DF6]/10 rounded-xl text-[10px] font-bold uppercase tracking-wider text-slate-200 bg-[#050816]/60 hover:bg-[#6D5DF6]/10 hover:border-[#6D5DF6]/45 transition-all cursor-pointer active:scale-95 text-left"
              >
                <span className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#10B981]"></span>
                  <span className="font-extrabold text-white">Alex Mercer</span> (Reader)
                </span>
                <span className="text-slate-400 font-mono text-[9px] lowercase">birtko5@gmail.com</span>
              </button>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};
