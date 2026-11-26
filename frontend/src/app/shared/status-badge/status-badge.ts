import { Component, input } from '@angular/core';
@Component({
  selector: 'app-status-badge',
  template: `<span class="badge" [class]="badgeClass()">{{ status() }}</span>`,
  styles: [`.badge{font-weight:600;border-radius:999px;padding:.48em .7em}.green{background:#198754}.blue{background:#2878a8}.yellow{background:#d39b18;color:#fff}.grey{background:#7a8791}.red{background:#c83d4b}`]
})
export class StatusBadge {
  status = input('');
  badgeClass() {
    const value = this.status();
    if (['ACTIVE','AVAILABLE','FULFILLED'].includes(value)) return 'green';
    if (value === 'ISSUED') return 'blue';
    if (['MAINTENANCE','SUSPENDED'].includes(value)) return 'yellow';
    if (value === 'OVERDUE') return 'red';
    return 'grey';
  }
}
