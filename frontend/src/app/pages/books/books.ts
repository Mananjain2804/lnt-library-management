import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { Subject, Subscription, debounceTime, distinctUntilChanged } from 'rxjs';
import { BookService } from '../../services/resource-services';
import { normalizeApiError } from '../../services/api-error';
import { Book } from '../../models/library.models';
import { PageHeader } from '../../shared/page-header/page-header';
import { Alert } from '../../shared/alert/alert';
import { ConfirmDialog } from '../../shared/confirm-dialog/confirm-dialog';


@Component({
  selector: 'app-books',
  imports: [RouterLink, PageHeader, Alert, ConfirmDialog],
  template: `
    <app-page-header title="Book Catalogue" subtitle="Search and manage library titles"><a routerLink="/books/new" class="btn btn-primary">Add book</a></app-page-header>
    <app-alert [message]="error()" type="danger" (dismiss)="error.set('')" />
    <div class="card card-soft mb-3"><div class="card-body"><input class="form-control" aria-label="Search books" placeholder="Search title, author, ISBN or category" [value]="query()" (input)="search($event)" /></div></div>
    @if (loading()) { <div class="text-secondary py-4">Loading books...</div> } @else {
      <div class="table-responsive"><table class="table table-hover">
        <thead><tr><th>ISBN</th><th>Title</th><th>Author</th><th>Category</th><th>Year</th><th class="text-end">Actions</th></tr></thead>
        <tbody>@for (book of books(); track book.bookId) { <tr><td>{{ book.isbn }}</td><td class="fw-semibold">{{ book.title }}</td><td>{{ book.authorName }}</td><td>{{ book.category || '-' }}</td><td>{{ book.publicationYear || '-' }}</td><td class="text-end"><a [routerLink]="['/books',book.bookId]" class="btn btn-sm btn-outline-secondary me-1">View</a><a [routerLink]="['/books',book.bookId,'edit']" class="btn btn-sm btn-outline-primary me-1">Edit</a><button class="btn btn-sm btn-outline-danger" (click)="askDelete(book)">Delete</button></td></tr> } @empty { <tr><td colspan="6" class="text-center text-secondary py-4">No books found.</td></tr> }</tbody>
      </table></div>
    }
    <app-confirm-dialog [open]="confirmOpen()" title="Delete book" [message]="deleteMessage" (confirm)="deleteConfirmed()" (cancel)="confirmOpen.set(false)" />
  `
})
export class Books implements OnInit {
  private req?: Subscription; // newest list request wins: an older, slower one is cancelled
  private service = inject(BookService);
  private search$ = new Subject<string>();
  books = signal<Book[]>([]);
  query = signal('');
  loading = signal(true);
  error = signal('');
  confirmOpen = signal(false);
  selected: Book | null = null;
  deleteMessage = '';
  ngOnInit() {
    this.search$.pipe(debounceTime(300), distinctUntilChanged()).subscribe(q => { this.query.set(q); this.load(); });
    this.load();
  }
  search(event: Event) { this.search$.next((event.target as HTMLInputElement).value); }
  load() { this.loading.set(true); this.req?.unsubscribe(); this.req = this.service.list(this.query()).subscribe({ next: v => { this.books.set(v); this.loading.set(false); }, error: (e: HttpErrorResponse) => this.fail(e) }); }
  askDelete(book: Book) { this.selected = book; this.deleteMessage = `Delete "${book.title}"?`; this.confirmOpen.set(true); }
  deleteConfirmed() { if (!this.selected) return; this.confirmOpen.set(false); this.service.delete(this.selected.bookId).subscribe({ next: () => { this.error.set(''); this.load(); }, error: (e: HttpErrorResponse) => this.fail(e) }); }
  fail(e: HttpErrorResponse) { this.loading.set(false); this.error.set(normalizeApiError(e).message); }
}
