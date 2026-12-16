import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Book, Member, BookCopy, Loan, Reservation, DashboardStats, DashboardCharts } from '../models/library.models';
function params(filters: Record<string, string | number | boolean | null | undefined>): HttpParams {
  let value = new HttpParams();
  Object.entries(filters).forEach(([key, entry]) => { if (entry !== '' && entry !== null && entry !== undefined) value = value.set(key, String(entry)); });
  return value;
}
@Injectable({ providedIn: 'root' }) export class DashboardService { private http = inject(HttpClient); get() { return this.http.get<DashboardStats>('/api/dashboard'); } charts() { return this.http.get<DashboardCharts>('/api/dashboard/charts'); } }
@Injectable({ providedIn: 'root' }) export class BookService {
  private http = inject(HttpClient);
  list(q = '') { return this.http.get<Book[]>('/api/books', { params: params({ q }) }); }
  get(id: number) { return this.http.get<Book>(`/api/books/${id}`); }
  create(body: unknown) { return this.http.post<Book>('/api/books', body); }
  update(id: number, body: unknown) { return this.http.put<Book>(`/api/books/${id}`, body); }
  delete(id: number) { return this.http.delete<void>(`/api/books/${id}`); }
}
@Injectable({ providedIn: 'root' }) export class MemberService {
  private http = inject(HttpClient);
  list(q = '') { return this.http.get<Member[]>('/api/members', { params: params({ q }) }); }
  get(id: number) { return this.http.get<Member>(`/api/members/${id}`); }
  create(body: unknown) { return this.http.post<Member>('/api/members', body); }
  update(id: number, body: unknown) { return this.http.put<Member>(`/api/members/${id}`, body); }
  delete(id: number) { return this.http.delete<Member>(`/api/members/${id}`); }
}
@Injectable({ providedIn: 'root' }) export class CopyService {
  private http = inject(HttpClient);
  list(bookId?: number, status = '') { return this.http.get<BookCopy[]>('/api/book-copies', { params: params({ bookId, status }) }); }
  get(id: number) { return this.http.get<BookCopy>(`/api/book-copies/${id}`); }
  create(body: unknown) { return this.http.post<BookCopy>('/api/book-copies', body); }
  update(id: number, body: unknown) { return this.http.put<BookCopy>(`/api/book-copies/${id}`, body); }
  delete(id: number) { return this.http.delete<void>(`/api/book-copies/${id}`); }
}
@Injectable({ providedIn: 'root' }) export class LoanService {
  private http = inject(HttpClient);
  list(filters: Record<string, string | number | boolean | null | undefined> = {}) { return this.http.get<Loan[]>('/api/loans', { params: params(filters) }); }
  get(id: number) { return this.http.get<Loan>(`/api/loans/${id}`); }
  issue(body: unknown) { return this.http.post<Loan>('/api/loans', body); }
  renew(id: number, dueDate: string) { return this.http.put<Loan>(`/api/loans/${id}`, { dueDate }); }
  returnLoan(id: number, damaged: boolean) { return this.http.put<Loan>(`/api/loans/${id}/return`, null, { params: params({ damaged }) }); }
}
@Injectable({ providedIn: 'root' }) export class ReservationService {
  private http = inject(HttpClient);
  list(filters: Record<string, string | number | null> = {}) { return this.http.get<Reservation[]>('/api/reservations', { params: params(filters) }); }
  get(id: number) { return this.http.get<Reservation>(`/api/reservations/${id}`); }
  create(body: unknown) { return this.http.post<Reservation>('/api/reservations', body); }
  update(id: number, body: unknown) { return this.http.put<Reservation>(`/api/reservations/${id}`, body); }
  cancel(id: number) { return this.http.delete<Reservation>(`/api/reservations/${id}`); }
}
