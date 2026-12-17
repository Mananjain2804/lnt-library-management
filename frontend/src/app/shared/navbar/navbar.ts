import { Component, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
@Component({
  selector: 'app-navbar',
  imports: [RouterLink, RouterLinkActive],
  template: `
    <nav class="navbar navbar-expand-lg navbar-dark">
      <div class="container-fluid px-lg-4">
        <a class="navbar-brand fw-bold" routerLink="/">Library<span>Desk</span></a>
        <button class="navbar-toggler" type="button" aria-label="Toggle navigation" (click)="open.set(!open())">
          <span class="navbar-toggler-icon"></span>
        </button>
        <div class="collapse navbar-collapse" [class.show]="open()">
          <ul class="navbar-nav ms-lg-4 me-auto">
            @for (link of links; track link.path) {
              <li class="nav-item"><a class="nav-link" [routerLink]="link.path" routerLinkActive="active" [routerLinkActiveOptions]="{exact: link.path === '/'}" (click)="open.set(false)">{{ link.label }}</a></li>
            }
          </ul>
        </div>
      </div>
    </nav>`,
  styles: [`.navbar{background:var(--navy);padding:.8rem 0}.navbar-brand span{color:#62c6cd}.nav-link{color:#dce7ed!important;margin:0 3px;border-radius:6px}.nav-link.active,.nav-link:hover{color:#fff!important;background:rgba(255,255,255,.1)}@media(max-width:991px){.navbar-nav{padding-top:.5rem}.nav-link{padding:.65rem 1rem}}`]
})
export class Navbar {
  open = signal(false);
  links = [
    { path: '/', label: 'Dashboard' }, { path: '/books', label: 'Books' },
    { path: '/copies', label: 'Copies' }, { path: '/members', label: 'Members' },
    { path: '/circulation', label: 'Circulation' }, { path: '/reservations', label: 'Reservations' }
  ];
}
