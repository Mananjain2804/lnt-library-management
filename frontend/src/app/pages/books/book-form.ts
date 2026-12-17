import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators, AbstractControl, ValidationErrors } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { BookService } from '../../services/resource-services';
import { normalizeApiError } from '../../services/api-error';
import { PageHeader } from '../../shared/page-header/page-header';
import { Alert } from '../../shared/alert/alert';
import { FieldError } from '../../shared/field-error/field-error';

@Component({
  selector: 'app-book-form',
  imports: [ReactiveFormsModule, PageHeader, Alert, FieldError],
  template: `
    <app-page-header [title]="id ? 'Edit book' : 'Add book'" subtitle="Catalogue details" />
    <app-alert [message]="error()" type="danger" (dismiss)="error.set('')" />
    <form [formGroup]="form" (ngSubmit)="save()" class="card card-soft">
      <div class="card-body">
        <div class="row g-3">
          <div class="col-md-4"><label class="form-label" for="isbn">ISBN</label><input id="isbn" class="form-control" formControlName="isbn"><app-field-error [control]="form.controls.isbn" [serverError]="fieldErrors['isbn'] || ''" patternMessage="Enter a 10- or 13-digit ISBN (a 10-digit one may end in X)." /></div>
          <div class="col-md-8"><label class="form-label" for="title">Title</label><input id="title" class="form-control" formControlName="title"><app-field-error [control]="form.controls.title" [serverError]="fieldErrors['title'] || ''" /></div>
          <div class="col-md-6"><label class="form-label" for="authorName">Author</label><input id="authorName" class="form-control" formControlName="authorName"><app-field-error [control]="form.controls.authorName" [serverError]="fieldErrors['authorName'] || ''" /></div>
          <div class="col-md-6"><label class="form-label" for="publisher">Publisher</label><input id="publisher" class="form-control" formControlName="publisher"><app-field-error [control]="form.controls.publisher" [serverError]="fieldErrors['publisher'] || ''" /></div>
          <div class="col-md-8"><label class="form-label" for="category">Category</label><input id="category" class="form-control" formControlName="category"><app-field-error [control]="form.controls.category" [serverError]="fieldErrors['category'] || ''" /></div>
          <div class="col-md-4"><label class="form-label" for="publicationYear">Publication year</label><input id="publicationYear" type="number" class="form-control" formControlName="publicationYear"><app-field-error [control]="form.controls.publicationYear" [serverError]="fieldErrors['publicationYear'] || ''" /></div>
        </div>
      </div>
      <div class="card-footer d-flex gap-2"><button class="btn btn-primary" [disabled]="saving || !form.valid">{{ saving ? 'Saving...' : 'Save book' }}</button><button type="button" class="btn btn-outline-secondary" (click)="cancel()">Cancel</button></div>
    </form>
  `
})
export class BookForm implements OnInit {
  private fb = inject(FormBuilder); private route = inject(ActivatedRoute); private router = inject(Router); private service = inject(BookService);
  id: number | null = null; version = 0; saving = false; error = signal(''); fieldErrors: Record<string,string> = {};
  form = this.fb.nonNullable.group({
    isbn: ['', [Validators.required, Validators.pattern(/^(?:\d{9}[0-9Xx]|\d{13})$/)]],
    title: ['', [Validators.required, Validators.maxLength(200)]],
    authorName: ['', [Validators.required, Validators.maxLength(150)]],
    publisher: ['', Validators.maxLength(150)], category: ['', Validators.maxLength(80)],
    publicationYear: [null as number | null, [Validators.min(1450), Validators.max(2100)]]
  });
  ngOnInit() { const id = this.route.snapshot.paramMap.get('id'); if (id) { this.id = Number(id); this.service.get(this.id).subscribe({ next: v => { this.version = v.version; this.form.patchValue({ isbn:v.isbn, title:v.title, authorName:v.authorName, publisher:v.publisher || '', category:v.category || '', publicationYear:v.publicationYear }); }, error: (e: HttpErrorResponse) => { this.error.set(normalizeApiError(e).message); this.form.disable(); } }); } }
  save() { this.form.markAllAsTouched(); if (!this.form.valid) return; this.saving = true; this.fieldErrors = {}; const raw = this.form.getRawValue(); const body = { ...raw, publisher: raw.publisher || null, category: raw.category || null, version: this.version }; const request = this.id ? this.service.update(this.id, body) : this.service.create(body); request.subscribe({ next: v => this.router.navigate(['/books', v.bookId]), error: (e: HttpErrorResponse) => { const n = normalizeApiError(e); this.error.set(n.message); this.fieldErrors = n.fieldErrors; this.saving = false; } }); }
  cancel() { this.router.navigate(this.id ? ['/books',this.id] : ['/books']); }
}
