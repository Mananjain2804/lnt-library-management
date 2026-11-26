import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { BookService, CopyService, MemberService, ReservationService } from '../../services/resource-services';
import { normalizeApiError } from '../../services/api-error';
import { Book, BookCopy, Reservation, Member } from '../../models/library.models';
import { PageHeader } from '../../shared/page-header/page-header';
import { Alert } from '../../shared/alert/alert';
import { StatusBadge } from '../../shared/status-badge/status-badge';

import { AuthService } from '../../services/auth';

@Component({
  selector: 'app-book-detail',
  imports: [RouterLink, ReactiveFormsModule, PageHeader, Alert, StatusBadge],
  template: `
    <app-page-header [title]="book()?.title || 'Book detail'" subtitle="Title information and lending history">
      @if (book() && auth.isLibrarian()) { <a [routerLink]="['/books',book()!.bookId,'edit']" class="btn btn-outline-primary me-2">Edit</a><a [routerLink]="['/copies/new']" [queryParams]="{bookId:book()!.bookId}" class="btn btn-primary">Add copy</a> }
    </app-page-header>
    <app-alert [message]="error()" type="danger" (dismiss)="error.set('')" /><app-alert [message]="success()" type="success" (dismiss)="success.set('')" />
    @if (book(); as b) {
      <div class="card card-soft mb-4"><div class="card-body"><dl class="row mb-0"><dt class="col-sm-2">ISBN</dt><dd class="col-sm-10">{{ b.isbn }}</dd><dt class="col-sm-2">Author</dt><dd class="col-sm-10">{{ b.authorName }}</dd><dt class="col-sm-2">Publisher</dt><dd class="col-sm-10">{{ b.publisher || '-' }}</dd><dt class="col-sm-2">Category</dt><dd class="col-sm-10">{{ b.category || '-' }}</dd><dt class="col-sm-2">Year</dt><dd class="col-sm-10">{{ b.publicationYear || '-' }}</dd></dl></div></div>
      <h3 class="h5">Copies</h3><div class="table-responsive mb-4"><table class="table"><thead><tr><th>Accession</th><th>Shelf</th><th>Status</th><th>Condition</th></tr></thead><tbody>@for (copy of copies(); track copy.copyId) { <tr><td>{{ copy.accessionNumber }}</td><td>{{ copy.shelfLocation || '-' }}</td><td><app-status-badge [status]="copy.copyStatus" /></td><td>{{ copy.conditionNotes || '-' }}</td> } @empty { <tr><td colspan="4" class="text-center text-secondary py-3">No copies added.</td></tr> }</tbody></table></div>
      <h3 class="h5">Reservations</h3>
      <form [formGroup]="reserveForm" (ngSubmit)="reserve()" class="card card-soft mb-3"><div class="card-body d-flex gap-2 align-items-end"><div class="flex-grow-1"><label class="form-label" for="memberId">Reserve for member</label><select id="memberId" class="form-select" formControlName="memberId"><option [ngValue]="null">Select member</option>@for (member of members(); track member.memberId) { <option [ngValue]="member.memberId">{{ member.membershipNumber }} · {{ member.fullName }}</option> }</select></div><button class="btn btn-primary" [disabled]="reserveForm.invalid">Reserve</button></div></form>
      <div class="table-responsive"><table class="table"><thead><tr><th>Member</th><th>Reserved</th><th>Expires</th><th>Status</th></tr></thead><tbody>@for (r of reservations(); track r.reservationId) { <tr><td>{{ r.member.fullName }}</td><td>{{ r.reservationDate }}</td><td>{{ r.expiryDate }}</td><td><app-status-badge [status]="r.reservationStatus" /></td> } @empty { <tr><td colspan="4" class="text-center text-secondary py-3">No reservations.</td></tr> }</tbody></table></div>
    }
  `
})
export class BookDetail implements OnInit {
  auth = inject(AuthService);
  private route = inject(ActivatedRoute); private books = inject(BookService); private copiesApi = inject(CopyService); private membersApi = inject(MemberService); private reservationsApi = inject(ReservationService); private fb = inject(FormBuilder);
  book = signal<Book | null>(null); copies = signal<BookCopy[]>([]); reservations = signal<Reservation[]>([]); members = signal<Member[]>([]); error = signal(''); success = signal('');
  reserveForm = this.fb.group({ memberId: [null as number | null, Validators.required] });
  ngOnInit() { const id = Number(this.route.snapshot.paramMap.get('id')); this.books.get(id).subscribe({ next: b => { this.book.set(b); this.loadCopies(id); this.loadReservations(id); }, error: (e: HttpErrorResponse) => this.error.set(normalizeApiError(e).message) }); this.membersApi.list().subscribe(v => this.members.set(v.filter(m => m.memberStatus === 'ACTIVE'))); }
  loadCopies(id: number) { this.copiesApi.list(id).subscribe(v => this.copies.set(v)); }
  loadReservations(id: number) { this.reservationsApi.list({ bookId:id }).subscribe(v => this.reservations.set(v)); }
  reserve() { if (this.reserveForm.invalid || !this.book()) return; this.error.set('');this.success.set(''); this.reservationsApi.create({ bookId:this.book()!.bookId, memberId:this.reserveForm.value.memberId }).subscribe({ next: () => { this.success.set('Reservation created.'); this.loadReservations(this.book()!.bookId); }, error: (e: HttpErrorResponse) => this.error.set(normalizeApiError(e).message) }); }
}
