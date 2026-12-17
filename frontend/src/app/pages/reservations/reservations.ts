import { Component,OnInit,inject,signal } from '@angular/core';
import { FormBuilder,ReactiveFormsModule,Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { Subscription } from 'rxjs';
import { ReservationService,BookService,MemberService } from '../../services/resource-services';
import { normalizeApiError } from '../../services/api-error';
import { Reservation,Book,Member,ReservationStatus } from '../../models/library.models';
import { PageHeader } from '../../shared/page-header/page-header';
import { Alert } from '../../shared/alert/alert';
import { StatusBadge } from '../../shared/status-badge/status-badge';
import { ConfirmDialog } from '../../shared/confirm-dialog/confirm-dialog';


@Component({
  selector:'app-reservations',
  imports:[ReactiveFormsModule,PageHeader,Alert,StatusBadge,ConfirmDialog],
  template:`
    <app-page-header title="Reservations" subtitle="Manage title holds" />
    <app-alert [message]="error()" type="danger" (dismiss)="error.set('')" /><app-alert [message]="success()" type="success" (dismiss)="success.set('')" />
    <div class="card card-soft mb-4"><div class="card-header bg-white fw-semibold">New reservation</div><div class="card-body"><form [formGroup]="form" (ngSubmit)="create()"><div class="row g-3 align-items-end"><div class="col-md-5"><label class="form-label" for="bookId">Book</label><select id="bookId" class="form-select" formControlName="bookId"><option [ngValue]="null">Select book</option>@for(b of books();track b.bookId){<option [ngValue]="b.bookId">{{b.title}}</option>}</select></div><div class="col-md-5"><label class="form-label" for="memberId">Member</label><select id="memberId" class="form-select" formControlName="memberId"><option [ngValue]="null">Select active member</option>@for(m of members();track m.memberId){<option [ngValue]="m.memberId">{{m.membershipNumber}} · {{m.fullName}}</option>}</select></div><div class="col-md-2"><button class="btn btn-primary w-100" [disabled]="form.invalid||saving">Create</button></div></div></form></div></div>
    <div class="d-flex gap-2 mb-3"><select class="form-select" style="max-width:220px" aria-label="Filter by status" [value]="status" (change)="setStatus($event)"><option value="ACTIVE">Active</option><option value="">All</option><option value="FULFILLED">Fulfilled</option><option value="CANCELLED">Cancelled</option><option value="EXPIRED">Expired</option></select></div>
    @if(loading()){<div class="text-secondary py-3">Loading reservations...</div>}@else{<div class="table-responsive"><table class="table table-hover"><thead><tr><th>Title</th><th>Member</th><th>Reserved</th><th>Expires</th><th>Status</th><th class="text-end">Actions</th></tr></thead><tbody>@for(r of reservations();track r.reservationId){<tr><td class="fw-semibold">{{r.book.title}}</td><td>{{r.member.fullName}}</td><td>{{r.reservationDate}}</td><td><input type="date" class="form-control form-control-sm" style="max-width:150px" [attr.aria-label]="'Expiry date for ' + r.member.fullName" [value]="expiryDates[r.reservationId]||r.expiryDate" (input)="setExpiry(r.reservationId,$event)"></td><td><app-status-badge [status]="r.reservationStatus" /></td><td class="text-end"><button class="btn btn-sm btn-outline-primary me-1" (click)="edit(r)">Save expiry</button>@if(r.reservationStatus==='ACTIVE'){<button class="btn btn-sm btn-outline-danger" (click)="askCancel(r)">Cancel</button>}</td></tr>}@empty{<tr><td colspan="6" class="text-center text-secondary py-4">No reservations found.</td></tr>}</tbody></table></div>}
    <app-confirm-dialog [open]="cancelOpen()" title="Cancel reservation" [message]="cancelMessage" (confirm)="cancelConfirmed()" (cancel)="cancelOpen.set(false)" />
  `
})
export class Reservations implements OnInit {
  private req?: Subscription; // newest list request wins: an older, slower one is cancelled
  private fb=inject(FormBuilder);private api=inject(ReservationService);private booksApi=inject(BookService);private membersApi=inject(MemberService);
  reservations=signal<Reservation[]>([]);books=signal<Book[]>([]);members=signal<Member[]>([]);error=signal('');success=signal('');loading=signal(true);saving=false;status='ACTIVE';cancelOpen=signal(false);selected:Reservation|null=null;cancelMessage='';expiryDates:Record<number,string>={};
  form=this.fb.group({bookId:[null as number|null,Validators.required],memberId:[null as number|null,Validators.required]});
  ngOnInit(){this.booksApi.list().subscribe(v=>this.books.set(v));this.membersApi.list().subscribe(v=>this.members.set(v.filter(m=>m.memberStatus==='ACTIVE')));this.load();}
  setStatus(e:Event){this.status=(e.target as HTMLSelectElement).value;this.load();}
  load(){this.loading.set(true);this.req?.unsubscribe();this.req=this.api.list({status:this.status||null}).subscribe({next:v=>{this.reservations.set(v);this.loading.set(false)},error:(e:HttpErrorResponse)=>this.fail(e)});}
  create(){if(this.form.invalid)return;this.saving=true;this.error.set('');this.success.set('');const v=this.form.value;this.api.create({bookId:v.bookId,memberId:v.memberId}).subscribe({next:()=>{this.success.set('Reservation created.');this.saving=false;this.form.reset({bookId:null,memberId:null});this.load()},error:(e:HttpErrorResponse)=>{this.error.set(normalizeApiError(e).message);this.saving=false}});}
  setExpiry(id:number,e:Event){this.expiryDates[id]=(e.target as HTMLInputElement).value;}
  edit(r:Reservation){this.error.set('');this.success.set('');const expiry=this.expiryDates[r.reservationId]||r.expiryDate;this.api.update(r.reservationId,{expiryDate:expiry,reservationStatus:r.reservationStatus,version:r.version}).subscribe({next:()=>{this.success.set('Reservation expiry updated.');this.load()},error:(e:HttpErrorResponse)=>this.error.set(normalizeApiError(e).message)});}
  askCancel(r:Reservation){this.selected=r;this.cancelMessage=`Cancel reservation for ${r.member.fullName} on "${r.book.title}"?`;this.cancelOpen.set(true);}
  cancelConfirmed(){if(!this.selected)return;this.cancelOpen.set(false);this.error.set('');this.success.set('');this.api.cancel(this.selected.reservationId).subscribe({next:()=>{this.success.set('Reservation cancelled.');this.load()},error:(e:HttpErrorResponse)=>this.error.set(normalizeApiError(e).message)});}
  fail(e:HttpErrorResponse){this.loading.set(false);this.error.set(normalizeApiError(e).message);}
}
