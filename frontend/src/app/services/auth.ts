import { HttpClient, HttpErrorResponse, HttpInterceptorFn, HttpParams } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, of, switchMap, tap, throwError } from 'rxjs';
import { StaffUser } from '../models/library.models';

/**
 * The signed-in staff member. The session itself is an HttpOnly cookie the browser keeps;
 * this service only mirrors GET /api/auth/me. CSRF is handled by HttpClient's built-in XSRF support
 * (it echoes the XSRF-TOKEN cookie as the X-XSRF-TOKEN header on every write).
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);
  readonly user = signal<StaffUser | null>(null);
  readonly isLibrarian = computed(() => this.user()?.role === 'LIBRARIAN');

  /** Loads the current session; also makes the server issue the XSRF-TOKEN cookie. Never errors. */
  refresh() {
    return this.http.get<StaffUser>('/api/auth/me').pipe(
      catchError(() => of(null)),
      tap(user => this.user.set(user)));
  }

  login(username: string, password: string) {
    const body = new HttpParams().set('username', username).set('password', password);
    return this.refresh().pipe( // guarantees a CSRF cookie exists before the POST
      switchMap(() => this.http.post<void>('/api/auth/login', body)),
      switchMap(() => this.refresh()));
  }

  logout() {
    return this.http.post<void>('/api/auth/logout', null).pipe(
      catchError(() => of(null)),
      tap(() => {
        this.user.set(null);
        this.router.navigate(['/login']);
      }));
  }

  /** The server answered 401: the session expired or was signed out elsewhere. */
  expired(returnUrl: string) {
    this.user.set(null);
    this.router.navigate(['/login'], { queryParams: { returnUrl } });
  }
}

export const authGuard: CanActivateFn = (_route, state) =>
  inject(AuthService).user() ? true : inject(Router).createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });

/** Catalogue maintenance pages. The API enforces the same rule; this only avoids showing a page that would fail. */
export const librarianGuard: CanActivateFn = () =>
  inject(AuthService).isLibrarian() ? true : inject(Router).createUrlTree(['/']);

/** Any 401 from a data call sends the user to the login page and back afterwards. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return next(req).pipe(catchError((e: HttpErrorResponse) => {
    if (e.status === 401 && !req.url.startsWith('/api/auth/')) auth.expired(router.url);
    return throwError(() => e);
  }));
};
