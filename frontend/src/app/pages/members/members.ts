import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { Subject,Subscription,debounceTime,distinctUntilChanged } from 'rxjs';
import { MemberService } from '../../services/resource-services';
import { normalizeApiError } from '../../services/api-error';
import { Member } from '../../models/library.models';
import { PageHeader } from '../../shared/page-header/page-header';
import { Alert } from '../../shared/alert/alert';
import { StatusBadge } from '../../shared/status-badge/status-badge';
import { ConfirmDialog } from '../../shared/confirm-dialog/confirm-dialog';


@Component({
  selector:'app-members',
  imports:[RouterLink,PageHeader,Alert,StatusBadge,ConfirmDialog],
  template:`
    <app-page-header title="Members" subtitle="Membership and account status"><a routerLink="/members/new" class="btn btn-primary">Register member</a></app-page-header>
    <app-alert [message]="error()" type="danger" (dismiss)="error.set('')" />
    <div class="card card-soft mb-3"><div class="card-body"><input class="form-control" aria-label="Search members" placeholder="Search name, email or membership number" [value]="query()" (input)="search($event)" /></div></div>
    @if (loading()) { <div class="text-secondary py-4">Loading members...</div> } @else { <div class="table-responsive"><table class="table table-hover"><thead><tr><th>Number</th><th>Name</th><th>Email</th><th>Phone</th><th>Status</th><th class="text-end">Actions</th></tr></thead><tbody>@for (member of members(); track member.memberId) { <tr><td>{{ member.membershipNumber }}</td><td class="fw-semibold">{{ member.fullName }}</td><td>{{ member.email }}</td><td>{{ member.phone || '-' }}</td><td><app-status-badge [status]="member.memberStatus" /></td><td class="text-end"><a [routerLink]="['/members',member.memberId]" class="btn btn-sm btn-outline-secondary me-1">View</a><a [routerLink]="['/members',member.memberId,'edit']" class="btn btn-sm btn-outline-primary me-1">Edit</a>@if(member.memberStatus !== 'INACTIVE'){<button class="btn btn-sm btn-outline-danger" (click)="ask(member)">Deactivate</button>}</td></tr> } @empty { <tr><td colspan="6" class="text-center text-secondary py-4">No members found.</td></tr> }</tbody></table></div> }
    <app-confirm-dialog [open]="confirmOpen()" title="Deactivate member" [message]="deactivateMessage" (confirm)="confirmed()" (cancel)="confirmOpen.set(false)" />
  `
})
export class Members implements OnInit {
  private req?: Subscription; // newest list request wins: an older, slower one is cancelled
  private service=inject(MemberService); private search$=new Subject<string>(); members=signal<Member[]>([]); query=signal(''); loading=signal(true); error=signal(''); confirmOpen=signal(false); selected:Member|null=null; deactivateMessage='';
  ngOnInit(){this.search$.pipe(debounceTime(300),distinctUntilChanged()).subscribe(q=>{this.query.set(q);this.load();});this.load();}
  search(e:Event){this.search$.next((e.target as HTMLInputElement).value);}
  load(){this.loading.set(true);this.req?.unsubscribe();this.req=this.service.list(this.query()).subscribe({next:v=>{this.members.set(v);this.loading.set(false)},error:(e:HttpErrorResponse)=>this.fail(e)});}
  ask(member:Member){this.selected=member;this.deactivateMessage=`Deactivate "${member.fullName}"?`;this.confirmOpen.set(true);}
  confirmed(){if(!this.selected)return;this.confirmOpen.set(false);this.error.set('');this.service.delete(this.selected.memberId).subscribe({next:()=>this.load(),error:(e:HttpErrorResponse)=>this.fail(e)});}
  fail(e:HttpErrorResponse){this.loading.set(false);this.error.set(normalizeApiError(e).message);}
}
