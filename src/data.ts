/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { DatabaseState, User, Book, BookCopy, BorrowRequest, BorrowRecord, Fine, FinePayment, Notification } from './types';

const generatedUsers: User[] = [];
const FIRST_NAMES = ['Liam', 'Sophia', 'James', 'Oliver', 'Emma', 'Declan', 'Ava', 'Charlotte', 'Noah', 'Mia', 'Benjamin', 'Amelia', 'Lucas', 'Harper', 'Henry', 'Evelyn', 'Alexander', 'Abigail', 'William', 'Emily', 'Daniel', 'Isabella', 'Michael', 'Madison', 'Ethan', 'Elizabeth', 'Aiden', 'Sofia', 'Matthew', 'Avery'];
const LAST_NAMES = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Rodriguez', 'Martinez', 'Hernandez', 'Lopez', 'Gonzalez', 'Wilson', 'Anderson', 'Thomas', 'Taylor', 'Moore', 'Jackson', 'Martin', 'Lee', 'Perez', 'Thompson', 'White', 'Harris', 'Sanchez', 'Clark', 'Ramirez', 'Lewis', 'Robinson'];
const STATES = ['NY', 'MA', 'TX', 'CA', 'WA', 'IL', 'FL', 'CO', 'OR', 'AZ'];

for (let i = 16; i <= 300; i++) {
  const seedVal = Math.sin(1500 + i) * 10000;
  const rand = seedVal - Math.floor(seedVal);
  const firstName = FIRST_NAMES[Math.floor(rand * FIRST_NAMES.length)];
  const lastName = LAST_NAMES[Math.floor((rand * 10) % LAST_NAMES.length)];
  const name = `${firstName} ${lastName}`;
  const email = `${firstName.toLowerCase()}.${lastName.toLowerCase()}.${i}@library.com`;
  const stateCode = STATES[Math.floor((rand * 100) % STATES.length)];
  const streetNum = 10 + Math.floor(rand * 900);
  const address = `${streetNum} Oakwood Rd, ${stateCode}`;
  const phone = `+1 (555) ${100 + Math.floor(rand * 900)}-${1000 + Math.floor(rand * 9000)}`;
  const joinedDate = `2025-${(1 + Math.floor(rand * 11)).toString().padStart(2, '0')}-${(1 + Math.floor(rand * 27)).toString().padStart(2, '0')}`;
  
  generatedUsers.push({
    id: `usr-user-${i}`,
    name,
    email,
    role: 'USER',
    address,
    phone,
    joinedDate
  });
}

export const DEFAULT_USERS: User[] = [
  {
    id: 'usr-admin-1',
    name: 'Sarah Jenkins',
    email: 'admin@library.com',
    role: 'ADMIN',
    address: '452 Elm St, New York, NY 10001',
    phone: '+1 (555) 019-2834',
    joinedDate: '2025-01-10'
  },
  {
    id: 'usr-lib-1',
    name: 'Robert Carver',
    email: 'librarian@library.com',
    role: 'LIBRARIAN',
    address: '89 Main Ave, Brooklyn, NY 11201',
    phone: '+1 (555) 014-9876',
    joinedDate: '2025-02-15'
  },
  {
    id: 'usr-user-1',
    name: 'Alex Mercer',
    email: 'birtko5@gmail.com', // Match active user's email
    role: 'USER',
    address: '742 Evergreen Terr, Springfield',
    phone: '+1 (555) 867-5309',
    joinedDate: '2025-05-20'
  },
  {
    id: 'usr-user-2',
    name: 'Eleanor Vance',
    email: 'eleanor@library.com',
    role: 'USER',
    address: '12 Hill House Lane, Boston, MA',
    phone: '+1 (555) 234-5678',
    joinedDate: '2025-06-01'
  },
  { id: 'usr-user-3', name: 'Liam Nelson', email: 'liam@library.com', role: 'USER', address: '123 Pine Rd, Seattle, WA', phone: '+1 (555) 739-1928', joinedDate: '2025-07-12' },
  { id: 'usr-user-4', name: 'Sophia Miller', email: 'sophia@library.com', role: 'USER', address: '456 Oak Dr, Chicago, IL', phone: '+1 (555) 438-2910', joinedDate: '2025-08-15' },
  { id: 'usr-user-5', name: 'Oliver Davis', email: 'oliver@library.com', role: 'USER', address: '789 Birch Ln, Portland, OR', phone: '+1 (555) 832-1029', joinedDate: '2025-09-01' },
  { id: 'usr-user-6', name: 'Emma Brown', email: 'emma@library.com', role: 'USER', address: '321 Elm St, Minneapolis, MN', phone: '+1 (555) 902-1823', joinedDate: '2025-09-18' },
  { id: 'usr-user-7', name: 'Jack Williams', email: 'jack@library.com', role: 'USER', address: '555 Cedar Ave, Austin, TX', phone: '+1 (555) 505-1821', joinedDate: '2025-10-05' },
  { id: 'usr-user-8', name: 'Clara Wilson', email: 'clara@library.com', role: 'USER', address: '444 Maple Way, Boston, MA', phone: '+1 (555) 606-2912', joinedDate: '2025-10-22' },
  { id: 'usr-user-9', name: 'Mason Martinez', email: 'mason@library.com', role: 'USER', address: '888 Redwood Blvd, San Jose, CA', phone: '+1 (555) 303-9481', joinedDate: '2025-11-12' },
  { id: 'usr-user-10', name: 'Olivia Taylor', email: 'olivia@library.com', role: 'USER', address: '777 Walnut St, Atlanta, GA', phone: '+1 (555) 202-8374', joinedDate: '2025-12-01' },
  { id: 'usr-user-11', name: 'Ethan Anderson', email: 'ethan@library.com', role: 'USER', address: '999 Ash Rd, Denver, CO', phone: '+1 (555) 808-1122', joinedDate: '2025-12-15' },
  { id: 'usr-user-12', name: 'Ava Thomas', email: 'ava@library.com', role: 'USER', address: '111 Cherry Ct, San Diego, CA', phone: '+1 (555) 707-3344', joinedDate: '2026-01-10' },
  { id: 'usr-user-13', name: 'Noah Jackson', email: 'noah@library.com', role: 'USER', address: '222 Spruce Dr, Phoenix, AZ', phone: '+1 (555) 606-5566', joinedDate: '2026-02-14' },
  { id: 'usr-user-14', name: 'Isabella White', email: 'isabella@library.com', role: 'USER', address: '333 Cypress Aly, Dallas, TX', phone: '+1 (555) 505-7788', joinedDate: '2026-03-01' },
  { id: 'usr-user-15', name: 'Logan Harris', email: 'logan@library.com', role: 'USER', address: '444 Sycamore Pl, Miami, FL', phone: '+1 (555) 404-9900', joinedDate: '2026-04-18' },
  ...generatedUsers
];

// ==========================================
// PROGRAMMATIC BOOK GENERATOR (300 BOOKS)
// ==========================================
const GENERATOR_CATEGORIES = ['Technology', 'Computer Science', 'Mathematics', 'Engineering', 'Classics', 'Business & Finance', 'General Science', 'AI & Analytics'];
const GENERATOR_AUTHORS = [
  'Martin Fowler', 'Donald Knuth', 'Grace Hopper', 'Claude Shannon', 'Thomas H. Cormen',
  'Martin Kleppmann', 'Jez Humble', 'Nicole Forsgren', 'Ada Lovelace', 'Linus Torvalds',
  'Dennis Ritchie', 'Bjarne Stroustrup', 'James Gosling', 'Guido van Rossum', 'Alan Turing',
  'Richard Feynman', 'Stephen Hawking', 'Albert Einstein', 'Isaac Newton', 'Marie Curie'
];
const SUBJECT_MODIFIERS = [
  'Advanced Processes in', 'Foundations of', 'Introduction to', 'The Art of', 'Mastering',
  'Principles of', 'Handbook of', 'Designing', 'Exploring', 'Demystifying',
  'Applied Theories of', 'The Pragmatic Guide to', 'A Deep Dive into', 'Practical'
];
const SUBJECT_NOUNS = [
  'Distributed Systems', 'Machine Learning Models', 'Quantum Engineering', 'Organic Chemistry',
  'Compiler Architecture', 'Database Internals', 'Statistical Mechanics', 'Discrete Mathematics',
  'Structural Steel Design', 'Financial Econometrics', 'Cybersecurity Protocols', 'Cloud-Native Microservices',
  'Game Theory Analytics', 'Cognitive Psychology', 'Nanotechnology and Graphene', 'Stochastic Systems'
];
const PUBLISHERS = ['MIT Press', 'Cambridge University Press', 'O\'Reilly Media', 'Addison-Wesley', 'Springer', 'Oxford Press', 'Prentice Hall'];

const bookCovers = [
  'https://images.unsplash.com/photo-1543002588-bfa74002ed7e?auto=format&fit=crop&q=80&w=400',
  'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&q=80&w=400',
  'https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=400',
  'https://images.unsplash.com/photo-1532012197267-da84d127e765?auto=format&fit=crop&q=80&w=400',
  'https://images.unsplash.com/photo-1506880018603-83d5b814b5a6?auto=format&fit=crop&w=400',
  'https://images.unsplash.com/photo-1516979187457-637abb4f9353?auto=format&fit=crop&w=400',
  'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?auto=format&fit=crop&w=400',
  'https://images.unsplash.com/photo-1509021436665-8f07dbf5bf1d?auto=format&fit=crop&w=400'
];

const generatedBooks: Book[] = [];
const generatedCopies: BookCopy[] = [];

// Seeded absolute consistent random numbers generator
let seed = 98765;
const nextRandom = () => {
  const x = Math.sin(seed++) * 10000;
  return x - Math.floor(x);
};

for (let i = 1; i <= 300; i++) {
  const cat = GENERATOR_CATEGORIES[Math.floor(nextRandom() * GENERATOR_CATEGORIES.length)];
  const auth = GENERATOR_AUTHORS[Math.floor(nextRandom() * GENERATOR_AUTHORS.length)];
  const mod = SUBJECT_MODIFIERS[Math.floor(nextRandom() * SUBJECT_MODIFIERS.length)];
  const noun = SUBJECT_NOUNS[Math.floor(nextRandom() * SUBJECT_NOUNS.length)];
  const title = `${mod} ${noun}`;
  const pub = PUBLISHERS[Math.floor(nextRandom() * PUBLISHERS.length)];
  const year = 1995 + Math.floor(nextRandom() * 32); // years 1995 to 2026
  
  const isbnDigits = Array.from({ length: 10 }, () => Math.floor(nextRandom() * 10)).join('');
  const isbn = `978${isbnDigits}`;
  
  const totalCopies = 2 + Math.floor(nextRandom() * 4); // 2 to 5 copies
  const bId = `bk-gen-${i}`;
  
  generatedBooks.push({
    id: bId,
    isbn,
    title,
    author: auth,
    category: cat,
    description: `A highly authoritative and comprehensive research handbook covering ${title.toLowerCase()}. Essential text published by ${pub} for research scholars, academic institutions, and modern advanced practitioners.`,
    publisher: pub,
    publishYear: year,
    totalCopies,
    availableCopies: totalCopies,
    coverUrl: bookCovers[Math.floor(nextRandom() * bookCovers.length)]
  });

  for (let c = 1; c <= totalCopies; c++) {
    generatedCopies.push({
      id: `cp-${bId}-${c}`,
      bookId: bId,
      copyNumber: c,
      status: 'AVAILABLE'
    });
  }
}

export const DEFAULT_BOOKS: Book[] = [
  {
    id: 'bk-1',
    isbn: '9780132350884',
    title: 'Clean Code: A Handbook of Agile Software Craftsmanship',
    author: 'Robert C. Martin',
    category: 'Technology',
    description: 'Even bad code can function. But if code isn\'t clean, it can bring a development organization to its knees. Every year, countless hours and significant resources are lost because of poorly written code. But it doesn\'t have to be that way.',
    publisher: 'Prentice Hall',
    publishYear: 2008,
    totalCopies: 4,
    availableCopies: 2,
    coverUrl: 'https://images.unsplash.com/photo-1532012197267-da84d127e765?auto=format&fit=crop&q=80&w=400'
  },
  {
    id: 'bk-2',
    isbn: '9780201633610',
    title: 'Design Patterns: Elements of Reusable Object-Oriented Software',
    author: 'Erich Gamma, Richard Helm, Ralph Johnson, John Vlissides',
    category: 'Computer Science',
    description: 'These four authors present a catalog of simple and succinct solutions to commonly occurring design problems. Previously undocumented, these 23 patterns allow designers to create more flexible, elegant, and ultimately reusable designs.',
    publisher: 'Addison-Wesley Professional',
    publishYear: 1994,
    totalCopies: 3,
    availableCopies: 1,
    coverUrl: 'https://images.unsplash.com/photo-1543002588-bfa74002ed7e?auto=format&fit=crop&q=80&w=400'
  },
  {
    id: 'bk-3',
    isbn: '9780451524935',
    title: 'Nineteen Eighty-Four (1984)',
    author: 'George Orwell',
    category: 'Classics',
    description: 'Written more than 70 years ago, 1984 was George Orwell\'s chilling prophecy about the future. And while 1984 has come and gone, his dystopian vision of a government that will do anything to control the narrative is timelier than ever.',
    publisher: 'Signet Classic',
    publishYear: 1949,
    totalCopies: 5,
    availableCopies: 4,
    coverUrl: 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&q=80&w=400'
  },
  {
    id: 'bk-4',
    isbn: '9780743273565',
    title: 'The Great Gatsby',
    author: 'F. Scott Fitzgerald',
    category: 'Classics',
    description: 'The Great Gatsby, F. Scott Fitzgerald\'s third book, stands as the supreme achievement of his career. This exemplary novel of the Jazz Age has been acclaimed by generations of readers which tells the story of Jay Gatsby and Daisy Buchanan.',
    publisher: 'Scribner',
    publishYear: 2004,
    totalCopies: 3,
    availableCopies: 2,
    coverUrl: 'https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&q=80&w=400'
  },
  ...generatedBooks
];

export const DEFAULT_COPIES: BookCopy[] = [
  // Clean Code Copies
  { id: 'cp-bk1-1', bookId: 'bk-1', copyNumber: 1, status: 'AVAILABLE' },
  { id: 'cp-bk1-2', bookId: 'bk-1', copyNumber: 2, status: 'BORROWED', borrowerId: 'usr-user-1' },
  { id: 'cp-bk1-3', bookId: 'bk-1', copyNumber: 3, status: 'AVAILABLE' },
  { id: 'cp-bk1-4', bookId: 'bk-1', copyNumber: 4, status: 'DAMAGED' },

  // Design Patterns Copies
  { id: 'cp-bk2-1', bookId: 'bk-2', copyNumber: 1, status: 'AVAILABLE' },
  { id: 'cp-bk2-2', bookId: 'bk-2', copyNumber: 2, status: 'BORROWED', borrowerId: 'usr-user-2' },
  { id: 'cp-bk2-3', bookId: 'bk-2', copyNumber: 3, status: 'LOST' },

  // 1984 Copies
  { id: 'cp-bk3-1', bookId: 'bk-3', copyNumber: 1, status: 'AVAILABLE' },
  { id: 'cp-bk3-2', bookId: 'bk-3', copyNumber: 2, status: 'AVAILABLE' },
  { id: 'cp-bk3-3', bookId: 'bk-3', copyNumber: 3, status: 'AVAILABLE' },
  { id: 'cp-bk3-4', bookId: 'bk-3', copyNumber: 4, status: 'AVAILABLE' },
  { id: 'cp-bk3-5', bookId: 'bk-3', copyNumber: 5, status: 'BORROWED', borrowerId: 'usr-user-1' },

  // The Great Gatsby Copies
  { id: 'cp-bk4-1', bookId: 'bk-4', copyNumber: 1, status: 'AVAILABLE' },
  { id: 'cp-bk4-2', bookId: 'bk-4', copyNumber: 2, status: 'AVAILABLE' },
  { id: 'cp-bk4-3', bookId: 'bk-4', copyNumber: 3, status: 'BORROWED', borrowerId: 'usr-user-2' },
  ...generatedCopies
];

const MORE_BORROW_REQUESTS: BorrowRequest[] = [
  { id: 'req-gen-1', userId: 'usr-user-3', bookId: 'bk-gen-5', requestDate: '2026-06-14', status: 'PENDING', librarianNotes: 'Requires verified student signature' },
  { id: 'req-gen-2', userId: 'usr-user-4', bookId: 'bk-gen-12', requestDate: '2026-06-13', status: 'PENDING', librarianNotes: 'Awaiting item return from vault' },
  { id: 'req-gen-3', userId: 'usr-user-5', bookId: 'bk-gen-24', requestDate: '2026-06-14', status: 'PENDING', librarianNotes: 'First-time borrow processing' },
  { id: 'req-gen-4', userId: 'usr-user-6', bookId: 'bk-gen-35', requestDate: '2026-06-12', status: 'PENDING', librarianNotes: 'ID check required' },
  { id: 'req-gen-5', userId: 'usr-user-7', bookId: 'bk-gen-50', requestDate: '2026-06-14', status: 'PENDING', librarianNotes: 'Verify stock reserves' },
  { id: 'req-gen-6', userId: 'usr-user-8', bookId: 'bk-gen-72', requestDate: '2026-06-13', status: 'PENDING', librarianNotes: 'Document delivery queue' },
  { id: 'req-gen-7', userId: 'usr-user-9', bookId: 'bk-gen-99', requestDate: '2026-06-14', status: 'PENDING', librarianNotes: 'Reviewing guest membership cap' },
  { id: 'req-gen-8', userId: 'usr-user-10', bookId: 'bk-gen-110', requestDate: '2026-06-13', status: 'PENDING', librarianNotes: 'Processing reservation request' },
  { id: 'req-gen-9', userId: 'usr-user-11', bookId: 'bk-gen-150', requestDate: '2026-06-14', status: 'PENDING', librarianNotes: 'Confirm courier address' },
  { id: 'req-gen-10', userId: 'usr-user-12', bookId: 'bk-gen-201', requestDate: '2026-06-12', status: 'PENDING', librarianNotes: 'Librarian approval pending' },
  { id: 'req-gen-11', userId: 'usr-user-13', bookId: 'bk-gen-254', requestDate: '2026-06-14', status: 'PENDING', librarianNotes: 'Standard pending check' },
  { id: 'req-gen-12', userId: 'usr-user-14', bookId: 'bk-gen-299', requestDate: '2026-06-13', status: 'PENDING', librarianNotes: 'Auto-processing queue' }
];

const MORE_BORROW_RECORDS: BorrowRecord[] = [];
const MORE_FINES: Fine[] = [];
const MORE_PAYMENTS: FinePayment[] = [];

// Loop exactly 404 times to build MORE_BORROW_RECORDS (407 total with the 3 static ones)
for (let i = 0; i < 404; i++) {
  const seedVal = Math.sin(3000 + i) * 10000;
  const rand = seedVal - Math.floor(seedVal);
  
  // Assign to a copy of a generated book sequentially to keep them unique
  const copy = generatedCopies[i % generatedCopies.length];
  const bookId = copy.bookId;
  const copyId = copy.id;
  
  // Spread loans among our 300 active members (from usr-user-3 to usr-user-300)
  const userNum = 3 + (i % 298);
  const userId = `usr-user-${userNum}`;
  
  let borrowDate = '';
  let dueDate = '';
  let note = '';
  
  if (i < 87) {
    // Exactly 87 Overdue records (reaches exactly 89 overdue books with the 2 static ones)
    // Custom weighted distribution for 87 overdue fines across Jan (1) to Jun (6)
    // to make sure each month has distinct signature statistics
    let monthVal = 1;
    if (i < 6) monthVal = 1;        // Jan: 6 items
    else if (i < 24) monthVal = 2;  // Feb: 18 items
    else if (i < 36) monthVal = 3;  // Mar: 12 items
    else if (i < 60) monthVal = 4;  // Apr: 24 items
    else if (i < 70) monthVal = 5;  // May: 10 items
    else monthVal = 6;              // Jun: 17 items

    const monthStr = monthVal.toString().padStart(2, '0');
    const daysOverdue = 5 + Math.floor(rand * 25); // 5 to 30 days overdue
    
    // Construct consistent date format in respective month
    const calculatedDay = 1 + (i % 28);
    const dayStr = calculatedDay.toString().padStart(2, '0');
    borrowDate = `2026-${monthStr}-01`;
    dueDate = `2026-${monthStr}-${dayStr}`;
    note = `Overdue book unit. A system notification warning was dispatched to member profile.`;
    
    // Issue corresponding UNPAID fine for each overdue record
    const fineAmount = daysOverdue * 0.50; 
    const fineId = `fn-gen-auto-od-${i}`;
    MORE_FINES.push({
      id: fineId,
      userId,
      bookId,
      borrowRecordId: `rec-gen-auto-${i}`,
      amount: fineAmount,
      reason: `Overdue Fine (${daysOverdue} days overdue @ $0.50/day)`,
      status: 'UNPAID',
      createdAt: dueDate
    });
  } else {
    // 317 Active on-time records
    // dueDate in the future relative to 2026-06-14 (loan duration 14 days)
    borrowDate = '2026-06-10';
    dueDate = '2026-06-24';
    note = `Active borrowing in transition. Safe ledger status certified.`;
  }
  
  MORE_BORROW_RECORDS.push({
    id: `rec-gen-auto-${i}`,
    userId,
    bookId,
    copyId,
    borrowDate,
    dueDate,
    status: 'BORROWED',
    notes: note
  });
}

// Generate 180 paid fines to build high-quality, realistic historical fine revenue data
for (let j = 0; j < 180; j++) {
  const seedVal = Math.sin(5000 + j) * 10000;
  const rand = seedVal - Math.floor(seedVal);
  const userNum = 3 + (j % 298);
  const userId = `usr-user-${userNum}`;
  const bookNum = 1 + (j % 300);
  const bookId = `bk-gen-${bookNum}`;
  
  // Custom non-uniform monthly distribution for 180 paid fines:
  // Jan (1): 15 items, Feb (2): 35 items, Mar (3): 20 items, 
  // Apr (4): 50 items, May (5): 25 items, Jun (6): 35 items
  let monthVal = 1;
  let scale = 1.0;
  if (j < 15) {
    monthVal = 1;
    scale = 0.7; // Lower average amount in Jan
  } else if (j < 50) {
    monthVal = 2;
    scale = 1.0;
  } else if (j < 70) {
    monthVal = 3;
    scale = 1.35; // Higher average amount in Mar
  } else if (j < 120) {
    monthVal = 4;
    scale = 0.85;
  } else if (j < 145) {
    monthVal = 5;
    scale = 1.6; // Even higher premium in May
  } else {
    monthVal = 6;
    scale = 1.1;
  }
  
  const amount = parseFloat((scale * (5 + Math.floor(rand * 45))).toFixed(2)); // Paid fines with scale
  const fineId = `fn-gen-auto-paid-${j}`;
  const dayStr = (1 + (j % 28)).toString().padStart(2, '0');
  const monthStr = monthVal.toString().padStart(2, '0');
  
  MORE_FINES.push({
    id: fineId,
    userId,
    bookId,
    amount,
    reason: rand > 0.5 ? 'Late return administrative assessment fee' : 'Slight spine/cover stain damage fine',
    status: 'PAID',
    createdAt: `2026-${monthStr}-${dayStr}`
  });
  
  MORE_PAYMENTS.push({
    id: `pay-gen-auto-${j}`,
    fineId,
    paymentDate: `2026-${monthStr}-${dayStr}`,
    amountPaid: amount,
    notes: `Card payment verified through core library console automated desk receipts.`
  });
}

// Post-process generatedCopies status based on MORE_BORROW_RECORDS to mark books as borrowed
MORE_BORROW_RECORDS.forEach(rec => {
  if (rec.status === 'BORROWED') {
    const matchedCopy = generatedCopies.find(c => c.id === rec.copyId);
    if (matchedCopy) {
      matchedCopy.status = 'BORROWED';
      matchedCopy.borrowerId = rec.userId;
    }
  }
});

// Also post-process availableCopies count in generatedBooks
generatedBooks.forEach(b => {
  const copiesOfThis = generatedCopies.filter(c => c.bookId === b.id);
  const availCount = copiesOfThis.filter(c => c.status === 'AVAILABLE').length;
  b.availableCopies = availCount;
});

export const DEFAULT_BORROW_REQUESTS: BorrowRequest[] = [
  {
    id: 'req-1',
    userId: 'usr-user-1',
    bookId: 'bk-2',
    requestDate: '2026-06-12',
    status: 'PENDING',
    librarianNotes: 'Under review'
  },
  {
    id: 'req-2',
    userId: 'usr-user-1',
    bookId: 'bk-1',
    requestDate: '2026-06-01',
    status: 'BORROWED',
    librarianNotes: 'Approved and issued copy #2'
  },
  {
    id: 'req-3',
    userId: 'usr-user-2',
    bookId: 'bk-4',
    requestDate: '2026-06-03',
    status: 'BORROWED',
    librarianNotes: 'Approved copy #3'
  },
  {
    id: 'req-4',
    userId: 'usr-user-1',
    bookId: 'bk-3',
    requestDate: '2026-05-18',
    status: 'BORROWED',
    librarianNotes: 'Auto-approved due to active subscription status'
  },
  ...MORE_BORROW_REQUESTS
];

export const DEFAULT_BORROW_RECORDS: BorrowRecord[] = [
  {
    id: 'rec-1',
    userId: 'usr-user-1',
    bookId: 'bk-1',
    copyId: 'cp-bk1-2',
    borrowDate: '2026-06-02',
    dueDate: '2026-06-16', // Due tomorrow (from 2026-06-14 and 15)
    notes: 'In good condition on issue',
    status: 'BORROWED'
  },
  {
    id: 'rec-2',
    userId: 'usr-user-2',
    bookId: 'bk-2',
    copyId: 'cp-bk2-2',
    borrowDate: '2026-05-20',
    dueDate: '2026-06-03', // Overdue (current date is June 14, 2026)
    notes: 'Slight cover wear',
    status: 'BORROWED'
  },
  {
    id: 'rec-3',
    userId: 'usr-user-1',
    bookId: 'bk-3',
    copyId: 'cp-bk3-5',
    borrowDate: '2026-05-10',
    dueDate: '2026-05-24', // Overdue of 21 days! Will generate an overdue fine.
    notes: 'Standard hardback version',
    status: 'BORROWED'
  },
  {
    id: 'rec-4',
    userId: 'usr-user-1',
    bookId: 'bk-4',
    copyId: 'cp-bk4-1',
    borrowDate: '2026-05-01',
    dueDate: '2026-05-15',
    notes: 'Returned on-time',
    status: 'RETURNED'
  },
  ...MORE_BORROW_RECORDS
];

export const DEFAULT_FINES: Fine[] = [
  {
    id: 'fn-1',
    userId: 'usr-user-1',
    bookId: 'bk-3',
    borrowRecordId: 'rec-3',
    amount: 10.50,
    reason: 'Overdue Fine (21 days overdue @ $0.50/day)',
    status: 'UNPAID',
    createdAt: '2026-05-25'
  },
  {
    id: 'fn-2',
    userId: 'usr-user-1',
    bookId: 'bk-1',
    amount: 15.00,
    reason: 'Damage Fine - Spill damage on pages',
    status: 'PAID',
    createdAt: '2026-06-05'
  },
  ...MORE_FINES
];

export const DEFAULT_NOTIFICATIONS: Notification[] = [
  {
    id: 'nt-1',
    userId: 'usr-user-1',
    title: 'Borrow Approved',
    message: 'Your borrow request for "Clean Code" was approved. Due date is June 16, 2026.',
    type: 'BORROW_APPROVED',
    read: false,
    createdAt: '2026-06-02T10:00:00Z'
  },
  {
    id: 'nt-2',
    userId: 'usr-user-1',
    title: 'Return Due Soon',
    message: 'Your borrowing for "Clean Code" is due back on June 16, 2026. Please return or renew in time.',
    type: 'DUE_SOON',
    read: false,
    createdAt: '2026-06-13T08:00:00Z'
  },
  {
    id: 'nt-3',
    userId: 'usr-user-1',
    title: 'Overdue Book Notification',
    message: 'Your borrowing for "Nineteen Eighty-Four" is 21 days overdue. A fine of $10.50 has been recorded.',
    type: 'OVERDUE',
    read: false,
    createdAt: '2026-05-25T09:00:00Z'
  },
  {
    id: 'nt-4',
    userId: 'usr-user-1',
    title: 'Fine Issued',
    message: 'A fine of $15.00 was issued for damage to copy #4 of "Clean Code".',
    type: 'FINE_ISSUED',
    read: true,
    createdAt: '2026-06-05T14:30:00Z'
  }
];

export const INITIAL_STATE: DatabaseState = {
  users: DEFAULT_USERS,
  books: DEFAULT_BOOKS,
  copies: DEFAULT_COPIES,
  borrowRequests: DEFAULT_BORROW_REQUESTS,
  borrowRecords: DEFAULT_BORROW_RECORDS,
  returnRecords: [],
  fines: DEFAULT_FINES,
  finePayments: [
    {
      id: 'pay-1',
      fineId: 'fn-2',
      paymentDate: '2026-06-05',
      amountPaid: 15.00,
      notes: 'Paid at check-out counter via credit card'
    },
    ...MORE_PAYMENTS
  ],
  notifications: DEFAULT_NOTIFICATIONS,
  systemConfig: {
    overdueRate: 0.50,
    damageCeiling: 20.00,
    replacementFee: 50.00
  }
};
