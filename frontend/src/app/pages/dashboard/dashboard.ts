import { Component, inject, signal, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { DashboardService, LoanService } from '../../services/resource-services';
import { normalizeApiError } from '../../services/api-error';
import { DashboardCharts, DashboardStats, Loan } from '../../models/library.models';
import { PageHeader } from '../../shared/page-header/page-header';
import { Alert } from '../../shared/alert/alert';
import { StatusBadge } from '../../shared/status-badge/status-badge';
import { DashboardChartsComponent } from './dashboard-charts';

import { AuthService } from '../../services/auth';

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, PageHeader, Alert, StatusBadge, DashboardChartsComponent],
  template: `
    <app-page-header title="Operations Dashboard" subtitle="Live overview of catalogue and lending activity">
      <a routerLink="/circulation" class="btn btn-primary me-2">Issue / Return</a>
      @if (auth.isLibrarian()) { <a routerLink="/books/new" class="btn btn-outline-secondary">Add book</a> }
    </app-page-header>
    <app-alert [message]="error()" type="danger" (dismiss)="error.set('')" />
    @if (loading()) { <div class="text-secondary py-5 text-center">Loading dashboard...</div> }
    @else {
      @if (stats(); as s) {
        <div class="row g-3 mb-4">
          @for (card of cards(s); track card.label) {
            <div class="col-6 col-md-4 col-xl-auto flex-xl-grow-1">
              <div class="card card-soft h-100"><div class="card-body"><div class="d-flex justify-content-between"><span class="text-secondary small">{{ card.label }}</span><span [class.text-danger]="card.alert" class="fs-4">●</span></div><div class="fs-3 fw-bold" [class.text-danger]="card.alert">{{ card.value }}</div></div></div>
            </div>
          }
        </div>
      }
      @if (charts(); as c) { <app-dashboard-charts [data]="c" /> }
      <div class="d-flex justify-content-between align-items-center mb-2"><h3 class="h5 mb-0">Overdue loans</h3><a routerLink="/circulation" class="small">View circulation</a></div>
      <div class="table-responsive">
        <table class="table table-hover">
          <thead><tr><th>Loan</th><th>Member</th><th>Title</th><th>Accession</th><th>Due date</th><th>Status</th></tr></thead>
          <tbody>
            @for (loan of overdue(); track loan.loanId) {
              <tr class="overdue-row"><td class="fw-semibold">{{ loan.loanNumber }}</td><td>{{ loan.member.fullName }}</td><td>{{ loan.copy.book.title }}</td><td>{{ loan.copy.accessionNumber }}</td><td>{{ loan.dueDate }}</td><td><app-status-badge status="OVERDUE" /></td></tr>
            } @empty { <tr><td colspan="6" class="text-center text-secondary py-4">No overdue loans.</td></tr> }
          </tbody>
        </table>
      </div>
      <div class="mt-4 d-flex gap-2"><a routerLink="/circulation" class="btn btn-outline-primary">Issue / Return</a>@if (auth.isLibrarian()) { <a routerLink="/books/new" class="btn btn-outline-secondary">Add book</a> }<a routerLink="/members/new" class="btn btn-outline-secondary">Register member</a></div>
    }
  `
})
export class Dashboard implements OnInit {
  auth = inject(AuthService);
  private dashboard = inject(DashboardService);
  private loans = inject(LoanService);
  stats = signal<DashboardStats | null>(null);
  charts = signal<DashboardCharts | null>(null);
  overdue = signal<Loan[]>([]);
  loading = signal(true);
  error = signal('');
  ngOnInit() {
    this.dashboard.get().subscribe({
      next: value => { this.stats.set(value); this.loadOverdue(); },
      error: (e: HttpErrorResponse) => this.fail(e)
    });
    this.dashboard.charts().subscribe({ next: value => this.charts.set(value), error: (e: HttpErrorResponse) => this.fail(e) });
  }
  private loadOverdue() {
    this.loans.list({ overdue: true }).subscribe({
      next: value => { this.overdue.set(value); this.loading.set(false); },
      error: (e: HttpErrorResponse) => this.fail(e)
    });
  }
  private fail(e: HttpErrorResponse) { this.loading.set(false); this.error.set(normalizeApiError(e).message); }
  cards(s: DashboardStats) {
    return [
      { label: 'Available copies', value: s.availableCopies, alert: false },
      { label: 'Active loans', value: s.activeLoans, alert: false },
      { label: 'Overdue loans', value: s.overdueLoans, alert: s.overdueLoans > 0 },
      { label: 'Total books', value: s.totalBooks, alert: false },
      { label: 'Total copies', value: s.totalCopies, alert: false },
      { label: 'Active members', value: s.activeMembers, alert: false },
      { label: 'Reservations', value: s.activeReservations, alert: false }
    ];
  }
}
