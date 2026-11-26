import { Component,inject,OnInit,signal } from '@angular/core';
import { ActivatedRoute,RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { MemberService,LoanService,ReservationService } from '../../services/resource-services';
import { normalizeApiError } from '../../services/api-error';
import { Member,Loan,Reservation } from '../../models/library.models';
import { PageHeader } from '../../shared/page-header/page-header';
import { Alert } from '../../shared/alert/alert';
import { StatusBadge } from '../../shared/status-badge/status-badge';

@Component({
  selector:'app-member-detail',
  imports:[RouterLink,PageHeader,Alert,StatusBadge],
  template:`
    <app-page-header [title]="member()?.fullName||'Member profile'" subtitle="Member details and history">@if(member()){<a [routerLink]="['/members',member()!.memberId,'edit']" class="btn btn-outline-primary">Edit member</a>}</app-page-header>
    <app-alert [message]="error()" type="danger" (dismiss)="error.set('')" />
    @if(member();as m){<div class="card card-soft mb-4"><div class="card-body"><dl class="row mb-0"><dt class="col-sm-3">Membership number</dt><dd class="col-sm-9">{{m.membershipNumber}}</dd><dt class="col-sm-3">Email</dt><dd class="col-sm-9">{{m.email}}</dd><dt class="col-sm-3">Phone</dt><dd class="col-sm-9">{{m.phone||'-'}}</dd><dt class="col-sm-3">Join date</dt><dd class="col-sm-9">{{m.joinDate}}</dd><dt class="col-sm-3">Status</dt><dd class="col-sm-9"><app-status-badge [status]="m.memberStatus" /></dd></dl></div></div>}
    <h3 class="h5">Loan history</h3><div class="table-responsive mb-4"><table class="table"><thead><tr><th>Loan</th><th>Title</th><th>Accession</th><th>Issued</th><th>Due</th><th>Status</th></tr></thead><tbody>@for(l of loans();track l.loanId){<tr [class.overdue-row]="l.overdue"><td>{{l.loanNumber}}</td><td>{{l.copy.book.title}}</td><td>{{l.copy.accessionNumber}}</td><td>{{l.issueDate}}</td><td>{{l.dueDate}}</td><td>@if(l.overdue){<app-status-badge status="OVERDUE" />}@else{<app-status-badge [status]="l.loanStatus" />}</td></tr>}@empty{<tr><td colspan="6" class="text-center text-secondary py-3">No loans.</td></tr>}</tbody></table></div>
    <h3 class="h5">Reservation history</h3><div class="table-responsive"><table class="table"><thead><tr><th>Title</th><th>Reserved</th><th>Expires</th><th>Status</th></tr></thead><tbody>@for(r of reservations();track r.reservationId){<tr><td>{{r.book.title}}</td><td>{{r.reservationDate}}</td><td>{{r.expiryDate}}</td><td><app-status-badge [status]="r.reservationStatus" /></td></tr>}@empty{<tr><td colspan="4" class="text-center text-secondary py-3">No reservations.</td></tr>}</tbody></table></div>
  `
})
export class MemberDetail implements OnInit {
  private route=inject(ActivatedRoute);private members=inject(MemberService);private loansApi=inject(LoanService);private reservationsApi=inject(ReservationService);
  member=signal<Member|null>(null);loans=signal<Loan[]>([]);reservations=signal<Reservation[]>([]);error=signal('');
  ngOnInit(){const id=Number(this.route.snapshot.paramMap.get('id'));this.members.get(id).subscribe({next:m=>this.member.set(m),error:(e:HttpErrorResponse)=>this.error.set(normalizeApiError(e).message)});this.loansApi.list({memberId:id}).subscribe(v=>this.loans.set(v));this.reservationsApi.list({memberId:id}).subscribe(v=>this.reservations.set(v));}
}
