import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { Subscription } from 'rxjs';
import { CopyService, BookService } from '../../services/resource-services';
import { normalizeApiError } from '../../services/api-error';
import { BookCopy, Book } from '../../models/library.models';
import { PageHeader } from '../../shared/page-header/page-header';
import { Alert } from '../../shared/alert/alert';
import { StatusBadge } from '../../shared/status-badge/status-badge';
import { ConfirmDialog } from '../../shared/confirm-dialog/confirm-dialog';


@Component({
  selector: 'app-copies',
  imports: [RouterLink, PageHeader, Alert, StatusBadge, ConfirmDialog],
  template: `
    <app-page-header title="Copy Inventory" subtitle="Physical copies across the catalogue"><a routerLink="/copies/new" class="btn btn-primary">Add copy</a></app-page-header>
    <app-alert [message]="error()" type="danger" (dismiss)="error.set('')" />
    <div class="card card-soft mb-3"><div class="card-body row g-2"><div class="col-md-6"><select class="form-select" aria-label="Filter by book" [value]="bookId || ''" (change)="setBook($event)"><option value="">All books</option>@for (book of books(); track book.bookId) { <option [value]="book.bookId">{{ book.title }}</option> }</select></div><div class="col-md-6"><select class="form-select" aria-label="Filter by status" [value]="status" (change)="setStatus($event)"><option value="">All statuses</option><option>AVAILABLE</option><option>ISSUED</option><option>MAINTENANCE</option><option>LOST</option></select></div></div></div>
    @if (loading()) { <div class="text-secondary py-4">Loading copies...</div> } @else { <div class="table-responsive"><table class="table table-hover"><thead><tr><th>Accession</th><th>Title</th><th>Shelf</th><th>Status</th><th>Condition</th><th class="text-end">Actions</th></tr></thead><tbody>@for (copy of copies(); track copy.copyId) { <tr><td class="fw-semibold">{{ copy.accessionNumber }}</td><td>{{ copy.book.title }}</td><td>{{ copy.shelfLocation || '-' }}</td><td><app-status-badge [status]="copy.copyStatus" /></td><td>{{ copy.conditionNotes || '-' }}</td><td class="text-end"><a [routerLink]="['/copies',copy.copyId,'edit']" class="btn btn-sm btn-outline-primary me-1">Edit</a><button class="btn btn-sm btn-outline-danger" (click)="askDelete(copy)">Delete</button></td></tr> } @empty { <tr><td colspan="6" class="text-center text-secondary py-4">No copies found.</td></tr> }</tbody></table></div> }
    <app-confirm-dialog [open]="confirmOpen()" title="Delete copy" [message]="deleteMessage" (confirm)="deleteConfirmed()" (cancel)="confirmOpen.set(false)" />
  `
})
export class Copies implements OnInit {
  private req?: Subscription; // newest list request wins: an older, slower one is cancelled
  private service = inject(CopyService); private booksApi = inject(BookService);
  copies = signal<BookCopy[]>([]); books = signal<Book[]>([]); loading = signal(true); error = signal(''); confirmOpen = signal(false); bookId: number | undefined; status = ''; selected: BookCopy | null = null; deleteMessage = '';
  ngOnInit() { this.booksApi.list().subscribe(v => this.books.set(v)); this.load(); }
  setBook(e: Event) { const v=(e.target as HTMLSelectElement).value; this.bookId=v ? Number(v):undefined; this.load(); }
  setStatus(e: Event) { this.status=(e.target as HTMLSelectElement).value; this.load(); }
  load() { this.loading.set(true); this.req?.unsubscribe(); this.req = this.service.list(this.bookId,this.status).subscribe({ next:v=>{this.copies.set(v);this.loading.set(false);}, error:(e:HttpErrorResponse)=>this.fail(e) }); }
  askDelete(copy:BookCopy) { this.selected=copy; this.deleteMessage=`Delete copy "${copy.accessionNumber}"?`; this.confirmOpen.set(true); }
  deleteConfirmed() { if(!this.selected)return; this.confirmOpen.set(false); this.error.set(''); this.service.delete(this.selected.copyId).subscribe({next:()=>this.load(),error:(e:HttpErrorResponse)=>this.fail(e)}); }
  fail(e:HttpErrorResponse) { this.loading.set(false); this.error.set(normalizeApiError(e).message); }
}
