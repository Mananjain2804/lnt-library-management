import { ApplicationConfig, inject, provideAppInitializer, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { routes } from './app.routes';
import { AuthService, authInterceptor } from './services/auth';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withComponentInputBinding()),
    // XSRF protection is on by default: HttpClient echoes the XSRF-TOKEN cookie as X-XSRF-TOKEN on writes.
    provideHttpClient(withInterceptors([authInterceptor])),
    // Know who is signed in before the first route guard runs.
    provideAppInitializer(() => firstValueFrom(inject(AuthService).refresh()))
  ]
};
