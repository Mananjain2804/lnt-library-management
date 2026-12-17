import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';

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

  it('shows every section', async () => {
    expect(await navLinks()).toEqual(['Dashboard', 'Books', 'Copies', 'Members', 'Circulation', 'Reservations']);
  });
});
