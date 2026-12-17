import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { CopyService, BookService } from '../../services/resource-services';
import { normalizeApiError } from '../../services/api-error';
import { Book, CopyStatus } from '../../models/library.models';
import { PageHeader } from '../../shared/page-header/page-header';
import { Alert } from '../../shared/alert/alert';
import { FieldError } from '../../shared/field-error/field-error';

@Component({
  selector:'app-copy-form',
  imports:[ReactiveFormsModule,PageHeader,Alert,FieldError],
  template:`
    <app-page-header [title]="id ? 'Edit copy' : 'Add copy'" subtitle="Physical inventory record" />
    <app-alert [message]="error()" type="danger" (dismiss)="error.set('')" />
    <form [formGroup]="form" (ngSubmit)="save()" class="card card-soft"><div class="card-body"><div class="row g-3">
      <div class="col-md-6"><label class="form-label" for="bookId">Book</label><select id="bookId" class="form-select" formControlName="bookId"><option [ngValue]="null">Select book</option>@for (book of books(); track book.bookId) { <option [ngValue]="book.bookId">{{ book.title }}</option> }</select><app-field-error [control]="form.controls.bookId" [serverError]="fieldErrors['bookId'] || ''" /></div>
      <div class="col-md-6"><label class="form-label" for="accessionNumber">Accession number</label><input id="accessionNumber" class="form-control" formControlName="accessionNumber"><app-field-error [control]="form.controls.accessionNumber" [serverError]="fieldErrors['accessionNumber'] || ''" /></div>
      <div class="col-md-6"><label class="form-label" for="shelfLocation">Shelf location</label><input id="shelfLocation" class="form-control" formControlName="shelfLocation"><app-field-error [control]="form.controls.shelfLocation" [serverError]="fieldErrors['shelfLocation'] || ''" /></div>
      <div class="col-md-6"><label class="form-label" for="copyStatus">Status</label>@if (issued()) { <input id="copyStatus" class="form-control" value="ISSUED" readonly /> } @else { <select id="copyStatus" class="form-select" formControlName="copyStatus"><option>AVAILABLE</option><option>MAINTENANCE</option><option>LOST</option></select> }</div>
      <div class="col-12"><label class="form-label" for="conditionNotes">Condition notes</label><textarea id="conditionNotes" class="form-control" rows="3" formControlName="conditionNotes"></textarea><app-field-error [control]="form.controls.conditionNotes" [serverError]="fieldErrors['conditionNotes'] || ''" /></div>
    </div></div><div class="card-footer d-flex gap-2"><button class="btn btn-primary" [disabled]="saving || !form.valid">{{ saving?'Saving...':'Save copy' }}</button><button type="button" class="btn btn-outline-secondary" (click)="router.navigate(['/copies'])">Cancel</button></div></form>
  `
})
export class CopyForm implements OnInit {
  private fb=inject(FormBuilder); private route=inject(ActivatedRoute); router=inject(Router); private service=inject(CopyService); private booksApi=inject(BookService);
  id:number|null=null; version:number|null=null; saving=false; error=signal(''); fieldErrors:Record<string,string>={}; issued=signal(false); books=signal<Book[]>([]);
  form=this.fb.nonNullable.group({bookId:[null as number|null,[Validators.required]],accessionNumber:['',[Validators.required,Validators.maxLength(30)]],shelfLocation:['',Validators.maxLength(50)],copyStatus:['AVAILABLE' as CopyStatus,Validators.required],conditionNotes:['',Validators.maxLength(255)]});
  ngOnInit(){ this.booksApi.list().subscribe(v=>this.books.set(v)); const id=this.route.snapshot.paramMap.get('id'); const preselect=this.route.snapshot.queryParamMap.get('bookId'); if(preselect)this.form.patchValue({bookId:Number(preselect)}); if(id){this.id=Number(id);this.service.get(this.id).subscribe({next:v=>{this.issued.set(v.copyStatus==='ISSUED');this.version=v.version;this.form.patchValue({bookId:v.book.bookId,accessionNumber:v.accessionNumber,shelfLocation:v.shelfLocation||'',copyStatus:v.copyStatus,conditionNotes:v.conditionNotes||''});}, error: (e: HttpErrorResponse) => { this.error.set(normalizeApiError(e).message); this.form.disable(); }});}}
  save(){this.form.markAllAsTouched();if(!this.form.valid)return;this.saving=true;this.fieldErrors={};const v=this.form.getRawValue();const body:Record<string,unknown>={bookId:v.bookId,accessionNumber:v.accessionNumber,shelfLocation:v.shelfLocation||null,conditionNotes:v.conditionNotes||null,version:this.version};if(!this.issued())body['copyStatus']=v.copyStatus;const r=this.id?this.service.update(this.id,body):this.service.create(body);r.subscribe({next:()=>this.router.navigate(['/copies']),error:(e:HttpErrorResponse)=>{const n=normalizeApiError(e);this.error.set(n.message);this.fieldErrors=n.fieldErrors;this.saving=false;}});}
}
