import { Routes } from '@angular/router';
import { authGuard, librarianGuard } from './services/auth';

export const routes: Routes = [
  { path: 'login', title: 'Sign in', loadComponent: () => import('./pages/login/login').then(m => m.Login) },
  {
    path: '',
    canActivateChild: [authGuard],
    children: [
      { path: '', pathMatch: 'full', title: 'Dashboard', loadComponent: () => import('./pages/dashboard/dashboard').then(m => m.Dashboard) },
      { path: 'books', title: 'Book Catalogue', loadComponent: () => import('./pages/books/books').then(m => m.Books) },
      { path: 'books/new', title: 'Add Book', canActivate: [librarianGuard], loadComponent: () => import('./pages/books/book-form').then(m => m.BookForm) },
      { path: 'books/:id/edit', title: 'Edit Book', canActivate: [librarianGuard], loadComponent: () => import('./pages/books/book-form').then(m => m.BookForm) },
      { path: 'books/:id', title: 'Book Detail', loadComponent: () => import('./pages/books/book-detail').then(m => m.BookDetail) },
      { path: 'copies', title: 'Copy Inventory', loadComponent: () => import('./pages/copies/copies').then(m => m.Copies) },
      { path: 'copies/new', title: 'Add Copy', canActivate: [librarianGuard], loadComponent: () => import('./pages/copies/copy-form').then(m => m.CopyForm) },
      { path: 'copies/:id/edit', title: 'Edit Copy', canActivate: [librarianGuard], loadComponent: () => import('./pages/copies/copy-form').then(m => m.CopyForm) },
      { path: 'members', title: 'Members', loadComponent: () => import('./pages/members/members').then(m => m.Members) },
      { path: 'members/new', title: 'Register Member', loadComponent: () => import('./pages/members/member-form').then(m => m.MemberForm) },
      { path: 'members/:id/edit', title: 'Edit Member', loadComponent: () => import('./pages/members/member-form').then(m => m.MemberForm) },
      { path: 'members/:id', title: 'Member Profile', loadComponent: () => import('./pages/members/member-detail').then(m => m.MemberDetail) },
      { path: 'circulation', title: 'Circulation', loadComponent: () => import('./pages/circulation/circulation').then(m => m.Circulation) },
      { path: 'reservations', title: 'Reservations', loadComponent: () => import('./pages/reservations/reservations').then(m => m.Reservations) },
    ]
  },
  { path: '**', redirectTo: '' }
];
