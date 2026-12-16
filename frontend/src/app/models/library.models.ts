export type MemberStatus = 'ACTIVE' | 'SUSPENDED' | 'INACTIVE';
export type CopyStatus = 'AVAILABLE' | 'ISSUED' | 'MAINTENANCE' | 'LOST';
export type LoanStatus = 'ACTIVE' | 'RETURNED';
export type ReservationStatus = 'ACTIVE' | 'FULFILLED' | 'CANCELLED' | 'EXPIRED';
export type StaffRole = 'LIBRARIAN' | 'ASSISTANT';
// version: optimistic lock. Send back the version you loaded on every update; a stale one gets 409.
export interface Book { bookId: number; isbn: string; title: string; authorName: string; publisher: string | null; category: string | null; publicationYear: number | null; version: number; }
export interface Member { memberId: number; membershipNumber: string; fullName: string; email: string; phone: string | null; joinDate: string; memberStatus: MemberStatus; version: number; }
export interface BookCopy { copyId: number; book: Book; accessionNumber: string; shelfLocation: string | null; copyStatus: CopyStatus; conditionNotes: string | null; version: number; }
export interface Loan { loanId: number; loanNumber: string; copy: BookCopy; member: Member; issueDate: string; dueDate: string; returnDate: string | null; loanStatus: LoanStatus; overdue: boolean; issuedBy: string | null; returnedBy: string | null; version: number; }
export interface Reservation { reservationId: number; book: Book; member: Member; reservationDate: string; expiryDate: string; reservationStatus: ReservationStatus; version: number; }
export interface DashboardStats { totalBooks: number; totalCopies: number; availableCopies: number; activeLoans: number; overdueLoans: number; activeMembers: number; activeReservations: number; }
export interface ChartSlice { label: string; count: number; }
export interface DashboardCharts { loanTrend: { date: string; onLoan: number; overdue: number }[]; copyStatus: ChartSlice[]; loansByCategory: ChartSlice[]; memberStatus: ChartSlice[]; }
export interface StaffUser { username: string; role: StaffRole; }
export interface ApiError { timestamp: string; status: number; error: string; message: string; fieldErrors?: Record<string, string> | null; }
export interface NormalizedApiError { message: string; fieldErrors: Record<string, string>; }
