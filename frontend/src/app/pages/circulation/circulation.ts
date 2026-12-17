import { Component,OnInit,inject,signal } from '@angular/core';
import { FormBuilder,ReactiveFormsModule,Validators,AbstractControl,ValidationErrors } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { LoanService,MemberService,CopyService } from '../../services/resource-services';
import { normalizeApiError } from '../../services/api-error';
import { Loan,Member,BookCopy } from '../../models/library.models';
import { PageHeader } from '../../shared/page-header/page-header';
import { Alert } from '../../shared/alert/alert';
import { StatusBadge } from '../../shared/status-badge/status-badge';
import { ConfirmDialog } from '../../shared/confirm-dialog/confirm-dialog';
import { FieldError } from '../../shared/field-error/field-error';

@Component({
  selector:'app-circulation',
  imports:[ReactiveFormsModule,PageHeader,Alert,StatusBadge,ConfirmDialog,FieldError],
  template:`
    <app-page-header title="Circulation" subtitle="Issue, renew and return physical copies" />
    <app-alert [message]="error()" type="danger" (dismiss)="error.set('')" /><app-alert [message]="success()" type="success" (dismiss)="success.set('')" />
    <div class="card card-soft mb-4"><div class="card-header bg-white fw-semibold">Issue a copy</div><div class="card-body">
      <form [formGroup]="issueForm" (ngSubmit)="issue()"><div class="row g-3 align-items-end">
        <div class="col-md-5"><label class="form-label" for="memberId">Member</label><select id="memberId" class="form-select" formControlName="memberId"><option [ngValue]="null">Select active member</option>@for(m of members();track m.memberId){<option [ngValue]="m.memberId">{{m.membershipNumber}} · {{m.fullName}}</option>}</select></div>
        <div class="col-md-4"><label class="form-label" for="copyId">Available copy</label><select id="copyId" class="form-select" formControlName="copyId"><option [ngValue]="null">Select available copy</option>@for(c of copies();track c.copyId){<option [ngValue]="c.copyId">{{c.accessionNumber}} · {{c.book.title}}</option>}</select></div>
        <div class="col-md-3"><label class="form-label" for="dueDate">Due date <span class="text-secondary">(optional)</span></label><input id="dueDate" type="date" class="form-control" formControlName="dueDate"><app-field-error [control]="issueForm.controls.dueDate" /></div>
      </div><button class="btn btn-primary mt-3" [disabled]="issueForm.invalid||issuing">{{issuing?'Issuing...':'Issue copy'}}</button></form>
    </div></div>
    <h3 class="h5 mb-2">Active loans</h3>
    @if(loading()){<div class="text-secondary py-3">Loading active loans...</div>}@else{<div class="table-responsive"><table class="table table-hover"><thead><tr><th>Loan</th><th>Member</th><th>Title</th><th>Accession</th><th>Issued</th><th>Due</th><th class="text-end">Actions</th></tr></thead><tbody>
      @for(l of loans();track l.loanId){<tr [class.overdue-row]="l.overdue"><td class="fw-semibold">{{l.loanNumber}}</td><td>{{l.member.fullName}}</td><td>{{l.copy.book.title}}</td><td>{{l.copy.accessionNumber}}</td><td>{{l.issueDate}}@if(l.issuedBy){<div class="small text-secondary">by {{l.issuedBy}}</div>}</td><td>{{l.dueDate}} @if(l.overdue){<app-status-badge status="OVERDUE" />}</td><td class="text-end"><input type="date" class="form-control form-control-sm d-inline-block me-1" style="width:150px" [max]="maxRenew" [attr.aria-label]="'New due date for ' + l.loanNumber" [value]="renewDates[l.loanId]||maxRenew" (input)="setRenew(l.loanId,$event)"><button class="btn btn-sm btn-outline-primary me-1" (click)="renew(l)">Renew</button><button class="btn btn-sm btn-outline-danger" (click)="askReturn(l)">Return</button></td></tr>}@empty{<tr><td colspan="7" class="text-center text-secondary py-4">No active loans.</td></tr>}
    </tbody></table></div>}
    <app-confirm-dialog [open]="returnOpen()" title="Return copy" [message]="returnMessage" checkboxLabel="Returned damaged" (confirm)="returnConfirmed($event)" (cancel)="returnOpen.set(false)" />
  `
})
export class Circulation implements OnInit {
  /** Renewals can extend a loan at most 14 days from today (enforced by the API too). */
  maxRenew = (() => { const d = new Date(); d.setDate(d.getDate() + 14); return d.toLocaleDateString('en-CA'); })();
  private fb=inject(FormBuilder);private loansApi=inject(LoanService);private membersApi=inject(MemberService);private copiesApi=inject(CopyService);
  members=signal<Member[]>([]);copies=signal<BookCopy[]>([]);loans=signal<Loan[]>([]);error=signal('');success=signal('');loading=signal(true);issuing=false;returnOpen=signal(false);selectedLoan:Loan|null=null;returnMessage='';renewDates:Record<number,string>={};
  issueForm=this.fb.group({memberId:[null as number|null,Validators.required],copyId:[null as number|null,Validators.required],dueDate:['',this.todayOrLater]});
  todayOrLater(control:AbstractControl):ValidationErrors|null{if(!control.value)return null;const today=new Date().toLocaleDateString('en-CA');return control.value<today?{beforeToday:true}:null;}
  ngOnInit(){this.loadMembers();this.loadCopies();this.loadLoans();}
  loadMembers(){this.membersApi.list().subscribe(v=>this.members.set(v.filter(m=>m.memberStatus==='ACTIVE')));}
  loadCopies(){this.copiesApi.list(undefined,'AVAILABLE').subscribe(v=>this.copies.set(v));}
  loadLoans(){this.loading.set(true);this.loansApi.list({status:'ACTIVE'}).subscribe({next:v=>{this.loans.set(v);this.loading.set(false)},error:(e:HttpErrorResponse)=>this.fail(e)});}
  issue(){this.issueForm.markAllAsTouched();if(this.issueForm.invalid)return;this.issuing=true;this.error.set('');this.success.set('');const v=this.issueForm.value;this.loansApi.issue({copyId:v.copyId,memberId:v.memberId,dueDate:v.dueDate||undefined}).subscribe({next:l=>{this.success.set(`Loan ${l.loanNumber} created successfully.`);this.issuing=false;this.issueForm.reset({memberId:null,copyId:null,dueDate:''});this.reloadAfterTransaction()},error:(e:HttpErrorResponse)=>{const n=normalizeApiError(e);this.error.set(n.message);this.issuing=false;}});
  }
  reloadAfterTransaction(){this.loadCopies();this.loadLoans();}
  askReturn(l:Loan){this.selectedLoan=l;this.returnMessage=`Return loan ${l.loanNumber} for ${l.member.fullName}?`;this.returnOpen.set(true);}
  returnConfirmed(damaged:boolean){if(!this.selectedLoan)return;this.returnOpen.set(false);this.error.set('');this.success.set('');this.loansApi.returnLoan(this.selectedLoan.loanId,damaged).subscribe({next:l=>{this.success.set(`Loan ${l.loanNumber} returned.`);this.reloadAfterTransaction()},error:(e:HttpErrorResponse)=>this.error.set(normalizeApiError(e).message)});}
  setRenew(id:number,e:Event){this.renewDates[id]=(e.target as HTMLInputElement).value;}
  renew(l:Loan){this.error.set('');this.success.set('');const due=this.renewDates[l.loanId]||this.maxRenew;if(due<new Date().toLocaleDateString('en-CA')){this.error.set('Renewal due date cannot be before today.');return;}this.loansApi.renew(l.loanId,due).subscribe({next:()=>{this.success.set(`Loan ${l.loanNumber} renewed.`);this.loadLoans()},error:(e:HttpErrorResponse)=>this.error.set(normalizeApiError(e).message)});}
  fail(e:HttpErrorResponse){this.loading.set(false);this.error.set(normalizeApiError(e).message);}
}
