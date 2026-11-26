import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../../services/auth';
import { normalizeApiError } from '../../services/api-error';
import { FieldError } from '../../shared/field-error/field-error';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, FieldError],
  template: `
    <div class="login-wrap">
      <form [formGroup]="form" (ngSubmit)="submit()" class="card card-soft login-card">
        <div class="card-body p-4">
          <h1 class="h4 mb-1">Sign in</h1>
          <p class="text-secondary mb-4">LibraryDesk staff access</p>
          @if (error()) { <div class="alert alert-danger py-2" role="alert">{{ error() }}</div> }
          <div class="mb-3">
            <label class="form-label" for="username">Username</label>
            <input id="username" class="form-control" formControlName="username" autocomplete="username">
            <app-field-error [control]="form.controls.username" />
          </div>
          <div class="mb-4">
            <label class="form-label" for="password">Password</label>
            <input id="password" type="password" class="form-control" formControlName="password" autocomplete="current-password">
            <app-field-error [control]="form.controls.password" />
          </div>
          <button class="btn btn-primary w-100" [disabled]="busy()">{{ busy() ? 'Signing in...' : 'Sign in' }}</button>
        </div>
      </form>
    </div>
  `,
  styles: [`.login-wrap{min-height:70vh;display:flex;align-items:center;justify-content:center}.login-card{width:100%;max-width:380px}`]
})
export class Login {
  private auth = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private fb = inject(FormBuilder);
  error = signal('');
  busy = signal(false);
  form = this.fb.nonNullable.group({ username: ['', Validators.required], password: ['', Validators.required] });

  submit() {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    this.busy.set(true);
    this.error.set('');
    const { username, password } = this.form.getRawValue();
    this.auth.login(username, password).subscribe({
      next: () => {
        this.busy.set(false);
        // navigateByUrl treats returnUrl as an in-app path, so it cannot redirect to another site.
        this.router.navigateByUrl(this.route.snapshot.queryParamMap.get('returnUrl') || '/');
      },
      error: (e: HttpErrorResponse) => {
        this.busy.set(false);
        this.error.set(e.status === 401 ? 'Invalid username or password.' : normalizeApiError(e).message);
        this.form.controls.password.reset();
      }
    });
  }
}
