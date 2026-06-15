/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useContext, useState, useEffect } from 'react';
import { DatabaseState, User, Book, BookCopy, BorrowRequest, BorrowRecord, ReturnRecord, Fine, FinePayment, Notification, Role, BookCondition, BookCopyStatus, FineStatus, BorrowRequestStatus, BorrowRecordStatus } from '../types';
import { INITIAL_STATE } from '../data';

interface DatabaseContextType {
  state: DatabaseState;
  currentUser: User | null;
  login: (email: string) => boolean;
  register: (name: string, email: string, address: string, phone: string) => boolean;
  logout: () => void;
  switchUser: (role: Role) => void;
  
  // Book Operations
  addBook: (title: string, author: string, isbn: string, category: string, description: string, publisher: string, publishYear: number, copiesCount: number, coverUrl?: string) => void;
  updateBook: (updatedBook: Book) => void;
  deleteBook: (bookId: string) => void;
  updateCopyStatus: (copyId: string, status: BookCopyStatus) => void;
  
  // Borrow Process
  submitBorrowRequest: (bookId: string) => { success: boolean; message: string };
  approveBorrowRequest: (requestId: string, copyId: string, borrowDate: string, dueDate: string, notes: string) => void;
  rejectBorrowRequest: (requestId: string, notes: string) => void;
  assignBorrowerDirectly: (bookId: string, borrowerId: string, copyId: string, borrowDate: string, dueDate: string, notes: string) => void;
  
  // Return System
  processReturn: (borrowRecordId: string, returnDate: string, condition: BookCondition) => { success: boolean; overdueDays: number; fineAmount: number };
  
  // Fine Operations
  issueFine: (userId: string, bookId: string, amount: number, reason: string, borrowRecordId?: string) => void;
  payFine: (fineId: string, amountPaid: number, notes?: string) => void;
  
  // User Management
  updateUser: (userId: string, updatedFields: Partial<Omit<User, 'id' | 'joinedDate'>>) => void;

  // Notifications
  markNotificationsAsRead: () => void;
  clearNotifications: () => void;

  // Admin Specific Operations
  adminCreateUser: (name: string, email: string, role: Role, address: string, phone: string) => boolean;
  adminDeleteUser: (userId: string) => void;
  updateSystemConfig: (overdueRate: number, damageCeiling: number, replacementFee: number) => void;
}

const DatabaseContext = createContext<DatabaseContextType | undefined>(undefined);

const LOCAL_STORAGE_KEY = 'smart_library_db';
const AUTH_USER_KEY = 'smart_library_user';

export const DatabaseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<DatabaseState>(() => {
    const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        // Ensure standard structure is verified and contains our large generated book list & rich user base
        if (parsed.users && parsed.books && parsed.copies && parsed.books.length >= 100 && parsed.users.length >= 290) {
          if (!parsed.systemConfig) {
            parsed.systemConfig = {
              overdueRate: 0.50,
              damageCeiling: 20.00,
              replacementFee: 50.00
            };
          }
          return parsed;
        }
      } catch (e) {
        console.error('Failed to parse database state from localStorage, resetting.', e);
      }
    }
    return INITIAL_STATE;
  });

  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const saved = localStorage.getItem(AUTH_USER_KEY);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return null;
      }
    }
    return null;
  });

  // Sync state to LocalStorage
  useEffect(() => {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  // Sync auth user to LocalStorage
  useEffect(() => {
    if (currentUser) {
      localStorage.setItem(AUTH_USER_KEY, JSON.stringify(currentUser));
    } else {
      localStorage.removeItem(AUTH_USER_KEY);
    }
  }, [currentUser]);

  // Auth Operations
  const login = (email: string): boolean => {
    const user = state.users.find(u => u.email.toLowerCase() === email.trim().toLowerCase());
    if (user) {
      setCurrentUser(user);
      return true;
    }
    return false;
  };

  const register = (name: string, email: string, address: string, phone: string): boolean => {
    const exists = state.users.some(u => u.email.toLowerCase() === email.trim().toLowerCase());
    if (exists) return false;

    const newUser: User = {
      id: `usr-user-${Date.now()}`,
      name,
      email: email.trim(),
      role: 'USER',
      address,
      phone,
      joinedDate: new Date().toISOString().split('T')[0]
    };

    setState(prev => ({
      ...prev,
      users: [...prev.users, newUser]
    }));
    setCurrentUser(newUser);

    // Create welcome notification
    addNotificationInternal(
      newUser.id,
      'Welcome to Smart Library!',
      `Hello ${name}, welcome of library membership. You can now browse catalog and submit borrow requests online.`,
      'BORROW_APPROVED'
    );

    return true;
  };

  const logout = () => {
    setCurrentUser(null);
  };

  const switchUser = (role: Role) => {
    const matched = state.users.find(u => u.role === role);
    if (matched) {
      setCurrentUser(matched);
    }
  };

  // Notification Helper
  const addNotificationInternal = (userId: string, title: string, message: string, type: 'BORROW_APPROVED' | 'BORROW_REJECTED' | 'DUE_SOON' | 'OVERDUE' | 'FINE_ISSUED' | 'FINE_PAID') => {
    const newNotif: Notification = {
      id: `nt-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      userId,
      title,
      message,
      type,
      read: false,
      createdAt: new Date().toISOString()
    };
    setState(prev => ({
      ...prev,
      notifications: [newNotif, ...prev.notifications]
    }));
  };

  // Admin / Librarian Books Management
  const addBook = (
    title: string,
    author: string,
    isbn: string,
    category: string,
    description: string,
    publisher: string,
    publishYear: number,
    copiesCount: number,
    coverUrl?: string
  ) => {
    const bookId = `bk-${Date.now()}`;
    const defaultCover = coverUrl || `https://images.unsplash.com/photo-1543002588-bfa74002ed7e?auto=format&fit=crop&q=80&w=400`;
    
    const newBook: Book = {
      id: bookId,
      isbn,
      title,
      author,
      category,
      description,
      publisher,
      publishYear,
      totalCopies: copiesCount,
      availableCopies: copiesCount,
      coverUrl: defaultCover
    };

    // Create book copies
    const newCopies: BookCopy[] = [];
    for (let i = 1; i <= copiesCount; i++) {
      newCopies.push({
        id: `cp-${bookId}-${i}`,
        bookId,
        copyNumber: i,
        status: 'AVAILABLE'
      });
    }

    setState(prev => ({
      ...prev,
      books: [...prev.books, newBook],
      copies: [...prev.copies, ...newCopies]
    }));
  };

  const updateBook = (updatedBook: Book) => {
    setState(prev => {
      // Calculate how many copies are currently marked as available
      const copiesOfThisBook = prev.copies.filter(c => c.bookId === updatedBook.id);
      const availableCount = copiesOfThisBook.filter(c => c.status === 'AVAILABLE').length;

      return {
        ...prev,
        books: prev.books.map(b => b.id === updatedBook.id ? {
          ...updatedBook,
          availableCopies: availableCount // keep synced
        } : b)
      };
    });
  };

  const deleteBook = (bookId: string) => {
    setState(prev => ({
      ...prev,
      books: prev.books.filter(b => b.id !== bookId),
      copies: prev.copies.filter(c => c.bookId !== bookId),
      borrowRequests: prev.borrowRequests.filter(r => r.bookId !== bookId)
    }));
  };

  const updateCopyStatus = (copyId: string, status: BookCopyStatus) => {
    setState(prev => {
      const copyToUpdate = prev.copies.find(c => c.id === copyId);
      if (!copyToUpdate) return prev;

      const newCopies = prev.copies.map(c => c.id === copyId ? { ...c, status, borrowerId: status === 'AVAILABLE' ? undefined : c.borrowerId } : c);
      
      // Re-calculate available copies
      const bookId = copyToUpdate.bookId;
      const availableCount = newCopies.filter(c => c.bookId === bookId && c.status === 'AVAILABLE').length;

      return {
        ...prev,
        copies: newCopies,
        books: prev.books.map(b => b.id === bookId ? { ...b, availableCopies: availableCount } : b)
      };
    });
  };

  // Borrow Flow
  const submitBorrowRequest = (bookId: string): { success: boolean; message: string } => {
    if (!currentUser) return { success: false, message: 'Please login to borrow books.' };
    
    // Check if user has an outstanding unpaid fine
    const hasUnpaidFines = state.fines.some(f => f.userId === currentUser.id && f.status === 'UNPAID');
    if (hasUnpaidFines) {
      return { success: false, message: 'Your block is restricted due to outstanding fine. Please pay first.' };
    }

    // Check if user already has an active borrowing or pending request for the same book
    const alreadyRequestPending = state.borrowRequests.some(r => r.userId === currentUser.id && r.bookId === bookId && r.status === 'PENDING');
    const alreadyHolding = state.borrowRecords.some(r => r.userId === currentUser.id && r.bookId === bookId && r.status === 'BORROWED');
    if (alreadyRequestPending) {
      return { success: false, message: 'You already have an outstanding request for this item.' };
    }
    if (alreadyHolding) {
      return { success: false, message: 'You currently holding this book.' };
    }

    // Check availability
    const targetBook = state.books.find(b => b.id === bookId);
    if (!targetBook || targetBook.availableCopies <= 0) {
      return { success: false, message: 'This book has no available copies at this moment.' };
    }

    const newRequest: BorrowRequest = {
      id: `req-${Date.now()}`,
      userId: currentUser.id,
      bookId,
      requestDate: new Date().toISOString().split('T')[0],
      status: 'PENDING',
      librarianNotes: 'Pending librarian verification'
    };

    setState(prev => ({
      ...prev,
      borrowRequests: [...prev.borrowRequests, newRequest]
    }));

    return { success: true, message: 'Your borrow request has been submitted successfully!' };
  };

  const approveBorrowRequest = (requestId: string, copyId: string, borrowDate: string, dueDate: string, notes: string) => {
    setState(prev => {
      const request = prev.borrowRequests.find(r => r.id === requestId);
      if (!request) return prev;

      const targetCopy = prev.copies.find(c => c.id === copyId);
      if (!targetCopy) return prev;

      // Create BorrowRecord
      const newRecord: BorrowRecord = {
        id: `rec-${Date.now()}`,
        userId: request.userId,
        bookId: request.bookId,
        copyId,
        borrowDate,
        dueDate,
        notes,
        status: 'BORROWED'
      };

      // Set copy of book to borrowed
      const updatedCopies = prev.copies.map(c => c.id === copyId ? { ...c, status: 'BORROWED' as BookCopyStatus, borrowerId: request.userId } : c);
      
      // Update book inventory count
      const updatedBooks = prev.books.map(b => b.id === request.bookId ? { 
        ...b, 
        availableCopies: Math.max(0, updatedCopies.filter(c => c.bookId === request.bookId && c.status === 'AVAILABLE').length)
      } : b);

      // Create success notification to borrower
      const borrower = prev.users.find(u => u.id === request.userId);
      if (borrower) {
        setTimeout(() => {
          addNotificationInternal(
            request.userId,
            'Borrow Request Approved',
            `Your borrow request for "${updatedBooks.find(b => b.id === request.bookId)?.title}" has been approved! Return by ${dueDate}.`,
            'BORROW_APPROVED'
          );
        }, 10);
      }

      return {
        ...prev,
        borrowRequests: prev.borrowRequests.map(r => r.id === requestId ? { ...r, status: 'BORROWED' as BorrowRequestStatus, librarianNotes: `Approved and matched with Copy #${targetCopy.copyNumber}` } : r),
        borrowRecords: [...prev.borrowRecords, newRecord],
        copies: updatedCopies,
        books: updatedBooks
      };
    });
  };

  const rejectBorrowRequest = (requestId: string, notes: string) => {
    setState(prev => {
      const request = prev.borrowRequests.find(r => r.id === requestId);
      if (!request) return prev;

      const bookTitle = prev.books.find(b => b.id === request.bookId)?.title || 'Book';

      setTimeout(() => {
        addNotificationInternal(
          request.userId,
          'Borrow Request Rejected',
          `Your request for "${bookTitle}" was rejected. Librarian notes: ${notes || 'No reason provided.'}`,
          'BORROW_REJECTED'
        );
      }, 10);

      return {
        ...prev,
        borrowRequests: prev.borrowRequests.map(r => r.id === requestId ? { ...r, status: 'REJECTED' as BorrowRequestStatus, librarianNotes: notes } : r)
      };
    });
  };

  const assignBorrowerDirectly = (bookId: string, borrowerId: string, copyId: string, borrowDate: string, dueDate: string, notes: string) => {
    setState(prev => {
      const targetBook = prev.books.find(b => b.id === bookId);
      if (!targetBook) return prev;

      // Create BorrowRecord
      const newRecord: BorrowRecord = {
        id: `rec-${Date.now()}`,
        userId: borrowerId,
        bookId,
        copyId,
        borrowDate,
        dueDate,
        notes,
        status: 'BORROWED'
      };

      // Set copy of book to borrowed
      const updatedCopies = prev.copies.map(c => c.id === copyId ? { ...c, status: 'BORROWED' as BookCopyStatus, borrowerId: borrowerId } : c);
      
      // Update book inventory count
      const updatedBooks = prev.books.map(b => b.id === bookId ? { 
        ...b, 
        availableCopies: Math.max(0, updatedCopies.filter(c => c.bookId === bookId && c.status === 'AVAILABLE').length)
      } : b);

      // Create random associated borrow request
      const manualRequest: BorrowRequest = {
        id: `req-direct-${Date.now()}`,
        userId: borrowerId,
        bookId,
        requestDate: borrowDate,
        status: 'BORROWED',
        librarianNotes: 'Issued directly by librarian'
      };

      setTimeout(() => {
        addNotificationInternal(
          borrowerId,
          'Book Issued Directly',
          `Librarian assigned you "${targetBook.title}". Due date is ${dueDate}.`,
          'BORROW_APPROVED'
        );
      }, 10);

      return {
        ...prev,
        borrowRequests: [...prev.borrowRequests, manualRequest],
        borrowRecords: [...prev.borrowRecords, newRecord],
        copies: updatedCopies,
        books: updatedBooks
      };
    });
  };

  // Return Processing
  const processReturn = (borrowRecordId: string, returnDate: string, condition: BookCondition): { success: boolean; overdueDays: number; fineAmount: number } => {
    const record = state.borrowRecords.find(r => r.id === borrowRecordId);
    if (!record || record.status !== 'BORROWED') {
      return { success: false, overdueDays: 0, fineAmount: 0 };
    }

    // Auto calculate overdue days
    const dDueDate = new Date(record.dueDate);
    const dReturnDate = new Date(returnDate);
    const msDiff = dReturnDate.getTime() - dDueDate.getTime();
    const overdueDays = msDiff > 0 ? Math.ceil(msDiff / (1000 * 60 * 60 * 24)) : 0;
    
    const config = state.systemConfig || { overdueRate: 0.50, damageCeiling: 20.00, replacementFee: 50.00 };
    
    // Fine rate: dynamic config per day
    const overdueAmount = overdueDays * config.overdueRate;
    let categoryAmount = 0;
    if (condition === 'DAMAGED') {
      categoryAmount = config.damageCeiling;
    } else if (condition === 'LOST') {
      categoryAmount = config.replacementFee;
    }

    const totalFine = overdueAmount + categoryAmount;

    setState(prev => {
      // Create ReturnRecord
      const newRetRecord: ReturnRecord = {
        id: `ret-${Date.now()}`,
        borrowRecordId,
        returnDate,
        condition,
        overdueDays,
        overdueFineAmount: overdueAmount
      };

      let nextCopyStatus: BookCopyStatus = 'AVAILABLE';
      if (condition === 'DAMAGED') nextCopyStatus = 'DAMAGED';
      else if (condition === 'LOST') nextCopyStatus = 'LOST';

      const updatedCopies = prev.copies.map(c => c.id === record.copyId ? { 
        ...c, 
        status: nextCopyStatus,
        borrowerId: undefined 
      } : c);

      const updatedBooks = prev.books.map(b => b.id === record.bookId ? {
        ...b,
        availableCopies: updatedCopies.filter(c => c.bookId === record.bookId && c.status === 'AVAILABLE').length
      } : b);

      // Create fine if amount > 0
      const updatedFines = [...prev.fines];
      if (totalFine > 0) {
        let fineId = `fn-${Date.now()}`;
        const fineReason = overdueDays > 0 
          ? `Overdue Fine: ${overdueDays} days @ $${config.overdueRate.toFixed(2)}/day${condition !== 'GOOD' ? ` + ${condition} book penalty ($${categoryAmount.toFixed(2)})` : ''}`
          : `${condition} book damage penalty`;

        updatedFines.push({
          id: fineId,
          userId: record.userId,
          bookId: record.bookId,
          borrowRecordId,
          amount: totalFine,
          reason: fineReason,
          status: 'UNPAID',
          createdAt: returnDate
        });

        setTimeout(() => {
          addNotificationInternal(
            record.userId,
            'Fine Issued',
            `A penalty fine of $${totalFine.toFixed(2)} was charged for your borrowing of "${updatedBooks.find(b => b.id === record.bookId)?.title}". Reason: ${fineReason}`,
            'FINE_ISSUED'
          );
        }, 10);
      }

      // Close corresponding borrow request as returned if there is matches
      const updatedRequests = prev.borrowRequests.map(req => {
        if (req.userId === record.userId && req.bookId === record.bookId && req.status === 'BORROWED') {
          return { ...req, status: 'RETURNED' as BorrowRequestStatus, librarianNotes: `Successfully returned in ${condition} condition on ${returnDate}` };
        }
        return req;
      });

      // Notify user about return
      setTimeout(() => {
        addNotificationInternal(
          record.userId,
          'Book Returned Successfully',
          `You returned "${updatedBooks.find(b => b.id === record.bookId)?.title}" on ${returnDate}. Status marked as returned.`,
          'BORROW_APPROVED'
        );
      }, 10);

      return {
        ...prev,
        borrowRecords: prev.borrowRecords.map(r => r.id === borrowRecordId ? { ...r, status: (condition === 'GOOD' ? 'RETURNED' : condition === 'DAMAGED' ? 'DAMAGED' : 'LOST') as BorrowRecordStatus } : r),
        returnRecords: [...prev.returnRecords, newRetRecord],
        copies: updatedCopies,
        books: updatedBooks,
        fines: updatedFines,
        borrowRequests: updatedRequests
      };
    });

    return { success: true, overdueDays, fineAmount: totalFine };
  };

  // Fine Actions
  const issueFine = (userId: string, bookId: string, amount: number, reason: string, borrowRecordId?: string) => {
    setState(prev => {
      const fineId = `fn-${Date.now()}`;
      const newFine: Fine = {
        id: fineId,
        userId,
        bookId,
        borrowRecordId,
        amount,
        reason,
        status: 'UNPAID',
        createdAt: new Date().toISOString().split('T')[0]
      };

      setTimeout(() => {
        addNotificationInternal(
          userId,
          'New Fine Levied',
          `An administrative fine of $${amount.toFixed(2)} was registered to your profile. Details: ${reason}`,
          'FINE_ISSUED'
        );
      }, 10);

      return {
        ...prev,
        fines: [...prev.fines, newFine]
      };
    });
  };

  const payFine = (fineId: string, amountPaid: number, notes?: string) => {
    setState(prev => {
      const fine = prev.fines.find(f => f.id === fineId);
      if (!fine) return prev;

      const newPayment: FinePayment = {
        id: `pay-${Date.now()}`,
        fineId,
        paymentDate: new Date().toISOString().split('T')[0],
        amountPaid,
        notes: notes || 'Paid at check-out desk'
      };

      setTimeout(() => {
        addNotificationInternal(
          fine.userId,
          'Fine Paid Successfully',
          `Recorded payment of $${amountPaid.toFixed(2)} for ${fine.reason}.`,
          'FINE_PAID'
        );
      }, 10);

      return {
        ...prev,
        fines: prev.fines.map(f => f.id === fineId ? { ...f, status: 'PAID' as FineStatus } : f),
        finePayments: [...prev.finePayments, newPayment]
      };
    });
  };

  const updateUser = (userId: string, updatedFields: Partial<Omit<User, 'id' | 'joinedDate'>>) => {
    setState(prev => ({
      ...prev,
      users: prev.users.map(u => u.id === userId ? { ...u, ...updatedFields } : u)
    }));
    // Also if the currently checked-in user is updated, update the state so localStorage gets standard updates
    if (currentUser && currentUser.id === userId) {
      setCurrentUser(prev => prev ? { ...prev, ...updatedFields } : null);
    }
  };

  const markNotificationsAsRead = () => {
    if (!currentUser) return;
    setState(prev => ({
      ...prev,
      notifications: prev.notifications.map(n => n.userId === currentUser.id ? { ...n, read: true } : n)
    }));
  };

  const clearNotifications = () => {
    if (!currentUser) return;
    setState(prev => ({
      ...prev,
      notifications: prev.notifications.filter(n => n.userId !== currentUser.id)
    }));
  };

  const adminCreateUser = (name: string, email: string, role: Role, address: string, phone: string): boolean => {
    const exists = state.users.some(u => u.email.toLowerCase() === email.trim().toLowerCase());
    if (exists) return false;

    const newUser: User = {
      id: `usr-${role.toLowerCase()}-${Date.now()}`,
      name,
      email: email.trim(),
      role,
      address,
      phone,
      joinedDate: new Date().toISOString().split('T')[0]
    };

    setState(prev => ({
      ...prev,
      users: [...prev.users, newUser]
    }));

    addNotificationInternal(
      newUser.id,
      'Account Privileges Configured',
      `Welcome ${name}! Your credentials have been authorized under the official ${role} platform role.`,
      'BORROW_APPROVED'
    );

    return true;
  };

  const adminDeleteUser = (userId: string) => {
    setState(prev => ({
      ...prev,
      users: prev.users.filter(u => u.id !== userId)
    }));
  };

  const updateSystemConfig = (overdueRate: number, damageCeiling: number, replacementFee: number) => {
    setState(prev => ({
      ...prev,
      systemConfig: {
        overdueRate,
        damageCeiling,
        replacementFee
      }
    }));
  };

  const resolvedCurrentUser = currentUser ? (state.users.find(u => u.id === currentUser.id) || currentUser) : null;

  return (
    <DatabaseContext.Provider value={{
      state,
      currentUser: resolvedCurrentUser,
      login,
      register,
      logout,
      switchUser,
      addBook,
      updateBook,
      deleteBook,
      updateCopyStatus,
      submitBorrowRequest,
      approveBorrowRequest,
      rejectBorrowRequest,
      assignBorrowerDirectly,
      processReturn,
      issueFine,
      payFine,
      updateUser,
      markNotificationsAsRead,
      clearNotifications,
      adminCreateUser,
      adminDeleteUser,
      updateSystemConfig
    }}>
      {children}
    </DatabaseContext.Provider>
  );
};

export const useDatabase = () => {
  const context = useContext(DatabaseContext);
  if (context === undefined) {
    throw new Error('useDatabase must be used within a DatabaseProvider');
  }
  return context;
};
