/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type Role = 'ADMIN' | 'LIBRARIAN' | 'USER';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  address: string;
  phone: string;
  joinedDate: string;
}

export interface Book {
  id: string;
  isbn: string;
  title: string;
  author: string;
  category: string;
  description: string;
  publisher: string;
  publishYear: number;
  totalCopies: number;
  availableCopies: number;
  coverUrl: string;
}

export type BookCopyStatus = 'AVAILABLE' | 'BORROWED' | 'RESERVED' | 'DAMAGED' | 'LOST';

export interface BookCopy {
  id: string;
  bookId: string;
  copyNumber: number;
  status: BookCopyStatus;
  borrowerId?: string;
}

export type BorrowRequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'BORROWED' | 'RETURNED';

export interface BorrowRequest {
  id: string;
  userId: string;
  bookId: string;
  requestDate: string;
  status: BorrowRequestStatus;
  librarianNotes?: string;
}

export type BorrowRecordStatus = 'BORROWED' | 'RETURNED' | 'LOST' | 'DAMAGED';

export interface BorrowRecord {
  id: string;
  userId: string;
  bookId: string;
  copyId: string;
  borrowDate: string;
  dueDate: string;
  notes?: string;
  status: BorrowRecordStatus;
}

export type BookCondition = 'GOOD' | 'DAMAGED' | 'LOST';

export interface ReturnRecord {
  id: string;
  borrowRecordId: string;
  returnDate: string;
  condition: BookCondition;
  overdueDays: number;
  overdueFineAmount: number;
}

export type FineStatus = 'UNPAID' | 'PAID';

export interface Fine {
  id: string;
  userId: string;
  bookId: string;
  borrowRecordId?: string;
  amount: number;
  reason: string;
  status: FineStatus;
  createdAt: string;
}

export interface FinePayment {
  id: string;
  fineId: string;
  paymentDate: string;
  amountPaid: number;
  notes?: string;
}

export type NotificationType =
  | 'BORROW_APPROVED'
  | 'BORROW_REJECTED'
  | 'DUE_SOON'
  | 'OVERDUE'
  | 'FINE_ISSUED'
  | 'FINE_PAID';

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: NotificationType;
  read: boolean;
  createdAt: string;
}

export interface SystemConfig {
  overdueRate: number;
  damageCeiling: number;
  replacementFee: number;
}

export interface DatabaseState {
  users: User[];
  books: Book[];
  copies: BookCopy[];
  borrowRequests: BorrowRequest[];
  borrowRecords: BorrowRecord[];
  returnRecords: ReturnRecord[];
  fines: Fine[];
  finePayments: FinePayment[];
  notifications: Notification[];
  systemConfig?: SystemConfig;
}
