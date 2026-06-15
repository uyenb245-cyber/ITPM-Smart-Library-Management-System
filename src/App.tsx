/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { DatabaseProvider, useDatabase } from './context/DatabaseContext';
import { LandingPage } from './components/LandingPage';
import { AuthPage } from './components/AuthPage';
import { UserPortal } from './components/UserPortal';
import { LibrarianPortal } from './components/LibrarianPortal';
import { AdminPortal } from './components/AdminPortal';
import { ShieldCheck, User } from 'lucide-react';

function AppContent() {
  const { currentUser, switchUser } = useDatabase();
  const [hash, setHash] = useState(window.location.hash || '#/');

  // Listen to browser navigation changes
  useEffect(() => {
    const handleHashChange = () => {
      setHash(window.location.hash || '#/');
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  // Handle active role-based routing guards & redirection
  useEffect(() => {
    const currentHash = window.location.hash || '#/';
    const isProtectedUser = currentHash.startsWith('#/user');
    const isProtectedLibrarian = currentHash.startsWith('#/librarian');
    const isProtectedAdmin = currentHash.startsWith('#/admin');
    const isProtected = isProtectedUser || isProtectedLibrarian || isProtectedAdmin;

    if (currentUser) {
      if (isProtected) {
        // Enforce role-based access only on protected routes
        if (currentUser.role === 'ADMIN' && !isProtectedAdmin) {
          window.location.hash = '#/admin/dashboard';
        } else if (currentUser.role === 'LIBRARIAN' && !isProtectedLibrarian) {
          window.location.hash = '#/librarian/dashboard';
        } else if (currentUser.role === 'USER' && !isProtectedUser) {
          window.location.hash = '#/user/dashboard';
        }
      }
    } else {
      if (isProtected) {
        // Unauthenticated guests accessing protected routes are redirected to safety (root /)
        window.location.hash = '#/';
      }
    }
  }, [currentUser, hash]);

  // Navigate utility helpers
  const handleNavigate = (targetHash: string) => {
    window.location.hash = targetHash;
    setHash(targetHash);
  };

  const handleBackToLanding = () => {
    handleNavigate('#/');
  };

  // Extract nested route specifics
  let activeView: 'landing' | 'auth' | 'user' | 'librarian' | 'admin' = 'landing';
  let userSubPath = 'dashboard';
  let selectedBookId = '';
  let landingSubPath = 'home';
  let authMode: 'login' | 'register' = 'login';
 
  if (hash === '#/' || hash === '') {
    activeView = 'landing';
    landingSubPath = 'home';
  } else if (hash === '#/catalog' || hash === '#/books') {
    activeView = 'landing';
    landingSubPath = 'catalog';
  } else if (hash === '#/about') {
    activeView = 'landing';
    landingSubPath = 'about';
  } else if (hash === '#/contact') {
    activeView = 'landing';
    landingSubPath = 'contact';
  } else if (hash.startsWith('#/book/')) {
    activeView = 'landing';
    landingSubPath = 'book-detail';
    selectedBookId = hash.replace('#/book/', '');
  } else if (hash.startsWith('#/books/')) {
    activeView = 'landing';
    landingSubPath = 'book-detail';
    selectedBookId = hash.replace('#/books/', '');
  } else if (hash === '#/login' || hash === '#/auth/login') {
    activeView = 'auth';
    authMode = 'login';
  } else if (hash === '#/register' || hash === '#/auth/register') {
    activeView = 'auth';
    authMode = 'register';
  } else if (hash.startsWith('#/admin')) {
    activeView = 'admin';
  } else if (hash.startsWith('#/librarian')) {
    activeView = 'librarian';
  } else if (hash.startsWith('#/user')) {
    activeView = 'user';
    if (hash.startsWith('#/user/book/')) {
      userSubPath = 'book-detail';
      selectedBookId = hash.replace('#/user/book/', '');
    } else {
      userSubPath = hash.replace('#/user/', '') || 'dashboard';
    }
  }

  return (
    <div className="App selection:bg-[#6D5DF6] selection:text-white font-sans antialiased text-[#1A1A1A]">
      
      {/* Primary view content selectors */}
      <div id="view-surface-root">
        {activeView === 'landing' && (
          <LandingPage 
            activeSubPath={landingSubPath} 
            selectedBookId={selectedBookId} 
            onNavigate={handleNavigate} 
          />
        )}

        {activeView === 'auth' && (
          <AuthPage onBackToLanding={handleBackToLanding} initialMode={authMode} />
        )}

        {activeView === 'user' && (
          <UserPortal 
            activeSubPath={userSubPath} 
            selectedBookId={selectedBookId} 
            onNavigate={handleNavigate} 
          />
        )}

        {activeView === 'librarian' && (
          <LibrarianPortal onNavigate={handleNavigate} />
        )}

        {activeView === 'admin' && (
          <AdminPortal onNavigate={handleNavigate} />
        )}
      </div>

    </div>
  );
}

export default function App() {
  return (
    <DatabaseProvider>
      <AppContent />
    </DatabaseProvider>
  );
}
