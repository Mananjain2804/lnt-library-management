import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { AuthService } from './services/auth';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
  });

  const navLinks = async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    return [...(fixture.nativeElement as HTMLElement).querySelectorAll('.nav-link')].map(a => a.textContent?.trim());
  };

  it('hides navigation until someone signs in', async () => {
    expect(await navLinks()).toEqual([]);
  });

  it('shows every section to a signed-in user', async () => {
    TestBed.inject(AuthService).user.set({ username: 'desk', role: 'ASSISTANT' });
    expect(await navLinks()).toEqual(['Dashboard', 'Books', 'Copies', 'Members', 'Circulation', 'Reservations']);
  });
});
