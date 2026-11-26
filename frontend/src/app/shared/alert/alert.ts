import { Component, input, output } from '@angular/core';
@Component({
  selector: 'app-alert',
  template: `@if (message()) { <div class="alert alert-{{ type() }} alert-dismissible" role="alert">{{ message() }}<button type="button" class="btn-close" aria-label="Close" (click)="dismiss.emit()"></button></div> }`
})
export class Alert { message = input(''); type = input<'success'|'danger'|'info'>('info'); dismiss = output<void>(); }
