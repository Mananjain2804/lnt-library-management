import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder,ReactiveFormsModule,Validators,AbstractControl,ValidationErrors } from '@angular/forms';
import { ActivatedRoute,Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { MemberService } from '../../services/resource-services';
import { normalizeApiError } from '../../services/api-error';
import { MemberStatus } from '../../models/library.models';
import { PageHeader } from '../../shared/page-header/page-header';
import { Alert } from '../../shared/alert/alert';
import { FieldError } from '../../shared/field-error/field-error';

@Component({
  selector:'app-member-form',
  imports:[ReactiveFormsModule,PageHeader,Alert,FieldError],
  template:`
    <app-page-header [title]="id?'Edit member':'Register member'" subtitle="Membership record" />
    <app-alert [message]="error()" type="danger" (dismiss)="error.set('')" />
    <form [formGroup]="form" (ngSubmit)="save()" class="card card-soft"><div class="card-body"><div class="row g-3">
      <div class="col-md-4"><label class="form-label" for="membershipNumber">Membership number</label><input id="membershipNumber" class="form-control" formControlName="membershipNumber"><app-field-error [control]="form.controls.membershipNumber" [serverError]="fieldErrors['membershipNumber']||''" /></div>
      <div class="col-md-8"><label class="form-label" for="fullName">Full name</label><input id="fullName" class="form-control" formControlName="fullName"><app-field-error [control]="form.controls.fullName" [serverError]="fieldErrors['fullName']||''" /></div>
      <div class="col-md-6"><label class="form-label" for="email">Email</label><input id="email" type="email" class="form-control" formControlName="email"><app-field-error [control]="form.controls.email" [serverError]="fieldErrors['email']||''" /></div>
      <div class="col-md-6"><label class="form-label" for="phone">Phone</label><input id="phone" class="form-control" formControlName="phone" placeholder="10 digits"><app-field-error [control]="form.controls.phone" [serverError]="fieldErrors['phone']||''" patternMessage="Enter a 10-digit phone number." /></div>
      <div class="col-md-6"><label class="form-label" for="joinDate">Join date</label><input id="joinDate" type="date" class="form-control" formControlName="joinDate"><app-field-error [control]="form.controls.joinDate" [serverError]="fieldErrors['joinDate']||''" /></div>
      @if(id) { <div class="col-md-6"><label class="form-label" for="memberStatus">Status</label><select id="memberStatus" class="form-select" formControlName="memberStatus"><option>ACTIVE</option><option>SUSPENDED</option><option>INACTIVE</option></select></div> }
    </div></div><div class="card-footer d-flex gap-2"><button class="btn btn-primary" [disabled]="saving||!form.valid">{{saving?'Saving...':'Save member'}}</button><button type="button" class="btn btn-outline-secondary" (click)="cancel()">Cancel</button></div></form>
  `
})
export class MemberForm implements OnInit {
  private fb=inject(FormBuilder);private route=inject(ActivatedRoute);private router=inject(Router);private service=inject(MemberService);
  id:number|null=null;version=0;saving=false;error=signal('');fieldErrors:Record<string,string>={};
  today=new Date().toLocaleDateString('en-CA');
  form=this.fb.nonNullable.group({
    membershipNumber:['',[Validators.required,Validators.maxLength(20)]],
    fullName:['',[Validators.required,Validators.minLength(2),Validators.maxLength(120)]],
    email:['',[Validators.required,Validators.email,Validators.maxLength(150)]],
    phone:['',Validators.pattern(/^\d{10}$/)],
    joinDate:[this.today,[Validators.required,this.futureDateValidator]],
    memberStatus:['ACTIVE' as MemberStatus]
  });
  ngOnInit(){const id=this.route.snapshot.paramMap.get('id');if(id){this.id=Number(id);this.service.get(this.id).subscribe({next:v=>{this.version=v.version;this.form.patchValue({membershipNumber:v.membershipNumber,fullName:v.fullName,email:v.email,phone:v.phone||'',joinDate:v.joinDate,memberStatus:v.memberStatus});}, error: (e: HttpErrorResponse) => { this.error.set(normalizeApiError(e).message); this.form.disable(); }});}}
  // Local date (not toISOString, which is UTC and would reject "today" between 00:00 and 05:30 IST).
  futureDateValidator(control:AbstractControl):ValidationErrors|null{const today=new Date().toLocaleDateString('en-CA');return control.value&&control.value>today?{futureDate:true}:null;}
  save(){this.form.markAllAsTouched();if(!this.form.valid)return;this.saving=true;this.fieldErrors={};const raw=this.form.getRawValue();const body={...raw,phone:raw.phone||null,version:this.version};const r=this.id?this.service.update(this.id,body):this.service.create(body);r.subscribe({next:v=>this.router.navigate(['/members',v.memberId]),error:(e:HttpErrorResponse)=>{const n=normalizeApiError(e);this.error.set(n.message);this.fieldErrors=n.fieldErrors;this.saving=false;}});}
  cancel(){this.router.navigate(this.id?['/members',this.id]:['/members']);}
}
